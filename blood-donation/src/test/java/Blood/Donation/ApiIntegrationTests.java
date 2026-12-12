package Blood.Donation;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** End-to-end API checks against in-memory H2 (no real MySQL data is touched). */
@SpringBootTest
@AutoConfigureMockMvc
class ApiIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper mapper;

    @Autowired
    private Blood.Donation.repository.EmailOtpRepository otpRepository;

    private static final String PRBC = "Packed Red Blood Cells (PRBC)";

    @Test
    void unauthenticatedRequestReturnsJson401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void registrationValidatesInputAndNeverExposesPasswordHash() throws Exception {
        String body = """
                {"email":"new.patient@example.com","password":"strongpass123",
                 "fullName":"Test Patient","phone":"9876500001","role":"patient","bloodGroup":"O+"}
                """;
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("new.patient@example.com"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());

        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\",\"password\":\"x\",\"fullName\":\"\",\"role\":\"patient\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors").exists());
    }

    @Test
    void loginReturnsTokenAndProfileIsReadable() throws Exception {
        String token = login("patient@bloodbridge.org");
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("patient@bloodbridge.org"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        mockMvc.perform(get("/api/patients/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Aarav Sharma"));
    }

    @Test
    void roleRulesAndInventoryOwnershipAreEnforced() throws Exception {
        String patient = login("patient@bloodbridge.org");
        String gov = login("govbank@bloodbridge.org");
        String privateBank = login("privatebank@bloodbridge.org");

        String newStock = """
                {"bloodGroup":"O+","component":"%s","batchNumber":"TEST-BATCH-1","units":10}
                """.formatted(PRBC);
        mockMvc.perform(post("/api/inventory").header("Authorization", "Bearer " + patient)
                        .contentType(MediaType.APPLICATION_JSON).content(newStock))
                .andExpect(status().isForbidden());

        String response = mockMvc.perform(post("/api/inventory").header("Authorization", "Bearer " + gov)
                        .contentType(MediaType.APPLICATION_JSON).content(newStock))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = mapper.readTree(response).get("id").asText();

        // A private bank cannot adjust a government bank's stock.
        mockMvc.perform(patch("/api/inventory/{id}/adjust", id)
                        .header("Authorization", "Bearer " + privateBank)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"unitsDelta\":5,\"reason\":\"should fail\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/inventory/shared").header("Authorization", "Bearer " + patient))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", not(empty())))
                .andExpect(jsonPath("$.content[0].clinicalReleaseNote").doesNotExist());
    }

    @Test
    void negativeStockIsRejected() throws Exception {
        String gov = login("govbank@bloodbridge.org");
        String response = mockMvc.perform(post("/api/inventory").header("Authorization", "Bearer " + gov)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bloodGroup\":\"A+\",\"component\":\"Whole Blood\",\"batchNumber\":\"NEG-TEST\",\"units\":3}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = mapper.readTree(response).get("id").asText();

        mockMvc.perform(patch("/api/inventory/{id}/adjust", id)
                        .header("Authorization", "Bearer " + gov)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"unitsDelta\":-100,\"reason\":\"invalid\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void requestLifecycleApproveFulfillAndDuplicateGuard() throws Exception {
        String patient = login("patient@bloodbridge.org");
        String gov = login("govbank@bloodbridge.org");

        String created = mockMvc.perform(post("/api/blood-requests")
                        .header("Authorization", "Bearer " + patient)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bloodGroup\":\"O+\",\"component\":\"" + PRBC + "\","
                                + "\"requiredUnits\":2,\"priority\":\"critical emergency\","
                                + "\"location\":\"Mumbai\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn().getResponse().getContentAsString();
        String id = mapper.readTree(created).get("id").asText();

        mockMvc.perform(post("/api/blood-requests/{id}/assign", id)
                        .header("Authorization", "Bearer " + gov)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bloodBankId\":1}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/blood-requests/{id}/approve", id)
                        .header("Authorization", "Bearer " + gov))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(post("/api/blood-requests/{id}/approve", id)
                        .header("Authorization", "Bearer " + gov))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("already APPROVED")));

        mockMvc.perform(post("/api/blood-requests/{id}/fulfill", id)
                        .header("Authorization", "Bearer " + gov))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FULFILLED"));
    }

    @Test
    void insufficientStockReturnsMeaningfulConflict() throws Exception {
        String patient = login("patient@bloodbridge.org");
        String gov = login("govbank@bloodbridge.org");
        String created = mockMvc.perform(post("/api/blood-requests")
                        .header("Authorization", "Bearer " + patient)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bloodGroup\":\"AB-\",\"component\":\"Whole Blood\",\"requiredUnits\":999,"
                                + "\"priority\":\"urgent\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = mapper.readTree(created).get("id").asText();
        mockMvc.perform(post("/api/blood-requests/{id}/assign", id)
                        .header("Authorization", "Bearer " + gov)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bloodBankId\":1}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/blood-requests/{id}/approve", id)
                        .header("Authorization", "Bearer " + gov))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("reported units available")));
    }

    @Test
    void priorityQueuePutsEmergencyBeforeOlderRoutineRequest() throws Exception {
        String patient = login("patient@bloodbridge.org");
        String gov = login("govbank@bloodbridge.org");
        mockMvc.perform(post("/api/blood-requests").header("Authorization", "Bearer " + patient)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bloodGroup\":\"B+\",\"component\":\"Whole Blood\",\"requiredUnits\":1,"
                                + "\"priority\":\"scheduled requirement\"}"))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/blood-requests").header("Authorization", "Bearer " + patient)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bloodGroup\":\"B+\",\"component\":\"Whole Blood\",\"requiredUnits\":1,"
                                + "\"priority\":\"critical emergency\"}"))
                .andExpect(status().isCreated());

        String queue = mockMvc.perform(get("/api/blood-requests/queue").header("Authorization", "Bearer " + gov))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        // First item must be an emergency (rank 0); older routine requests come later.
        org.junit.jupiter.api.Assertions.assertEquals("critical emergency",
                mapper.readTree(queue).get(0).get("priority").asText());
    }

    @Test
    void suggestionsAndNotificationsAreAvailable() throws Exception {
        String patient = login("patient@bloodbridge.org");
        mockMvc.perform(get("/api/blood-requests/suggestions")
                        .header("Authorization", "Bearer " + patient)
                        .param("bloodGroup", "O+")
                        .param("component", PRBC)
                        .param("requiredUnits", "1")
                        .param("latitude", "19.076")
                        .param("longitude", "72.8777"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.staffConfirmationRequired").value(true))
                .andExpect(jsonPath("$.note", containsString("Informational only")));

        mockMvc.perform(get("/api/notifications").header("Authorization", "Bearer " + patient))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", notNullValue()));
        mockMvc.perform(get("/api/notifications/unread-count").header("Authorization", "Bearer " + patient))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").exists());
    }

    @Test
    void logoutRevokesToken() throws Exception {
        String token = login("patient@bloodbridge.org");
        mockMvc.perform(post("/api/auth/logout").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void claimNextPicksEmergencyBeforeOlderUrgentRequest() throws Exception {
        String patient = login("patient@bloodbridge.org");
        String gov = login("govbank@bloodbridge.org");

        String created = mockMvc.perform(post("/api/blood-requests")
                        .header("Authorization", "Bearer " + patient)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bloodGroup\":\"B+\",\"component\":\"Whole Blood\",\"requiredUnits\":1,"
                                + "\"priority\":\"critical emergency\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String emergencyId = mapper.readTree(created).get("id").asText();

        String claimed = mockMvc.perform(post("/api/blood-requests/queue/claim")
                        .header("Authorization", "Bearer " + gov)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        org.junit.jupiter.api.Assertions.assertEquals(emergencyId,
                mapper.readTree(claimed).get("id").asText());
    }

    @Test
    void anotherHospitalCannotReadHospitalRequest() throws Exception {
        String admin = login("admin@bloodbridge.org");
        String hospital = login("hospital@bloodbridge.org");

        String registered = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"other.hospital@example.com\",\"password\":\"strongpass123\","
                                + "\"confirmPassword\":\"strongpass123\",\"phone\":\"9876500002\","
                                + "\"fullName\":\"Other Hospital\",\"role\":\"hospital\","
                                + "\"institutionName\":\"Other Hospital\",\"registrationNumber\":\"MH-OTHER-2002\","
                                + "\"address\":\"1 Test Road\",\"city\":\"Kolkata\",\"district\":\"Kolkata\","
                                + "\"state\":\"West Bengal\",\"contactPhone\":\"9876500002\","
                                + "\"contactEmail\":\"other.hospital@example.com\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String hospitalId = mapper.readTree(registered).get("linkedEntityId").asText();

        // Pending institutions cannot log in until an administrator approves via the queue.
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"other.hospital@example.com\",\"password\":\"strongpass123\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(patch("/api/admin/registrations/hospitals/{id}", hospitalId)
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("APPROVED"));
        String otherHospital = mapper.readTree(mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"other.hospital@example.com\",\"password\":\"strongpass123\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("accessToken").asText();

        String created = mockMvc.perform(post("/api/blood-requests")
                        .header("Authorization", "Bearer " + hospital)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bloodGroup\":\"A+\",\"component\":\"Whole Blood\",\"requiredUnits\":1}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String requestId = mapper.readTree(created).get("id").asText();

        mockMvc.perform(get("/api/blood-requests/{id}", requestId)
                        .header("Authorization", "Bearer " + otherHospital))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/blood-requests/{id}", requestId)
                        .header("Authorization", "Bearer " + hospital))
                .andExpect(status().isOk());
    }

    @Test
    void publicDirectoryIsReadableWithoutLoginAndPendingIsHidden() throws Exception {
        mockMvc.perform(get("/api/hospitals")).andExpect(status().isOk());
        mockMvc.perform(get("/api/blood-banks")).andExpect(status().isOk());
        mockMvc.perform(get("/api/facilities")).andExpect(status().isOk());

        String admin = login("admin@bloodbridge.org");
        String body = "{\"email\":\"pending.bank@example.com\",\"password\":\"strongpass123\","
                + "\"confirmPassword\":\"strongpass123\",\"phone\":\"9876500003\","
                + "\"fullName\":\"Pending Bank Person\",\"role\":\"private_blood_bank\","
                + "\"institutionName\":\"Pending Bank\",\"address\":\"2 Test Road\",\"city\":\"Kolkata\","
                + "\"district\":\"Kolkata\",\"state\":\"West Bengal\"}";
        String registered = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String bankId = mapper.readTree(registered).get("linkedEntityId").asText();

        // Pending: cannot log in, not visible publicly by id, appears in admin queue.
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"pending.bank@example.com\",\"password\":\"strongpass123\"}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/blood-banks/{id}", bankId)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/admin/registrations/pending")
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.institutionName=='Pending Bank')]").exists())
                .andExpect(jsonPath("$[?(@.contactEmail=='pending.bank@example.com')]").exists())
                .andExpect(jsonPath("$[?(@.passwordHash)]").doesNotExist());

        // Rejection keeps login blocked; approval allows login with the registered email/password.
        mockMvc.perform(patch("/api/admin/registrations/blood-banks/{id}", bankId)
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"REJECTED\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"pending.bank@example.com\",\"password\":\"strongpass123\"}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/admin/registrations/blood-banks/{id}", bankId)
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isOk());
        String token = mapper.readTree(mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"pending.bank@example.com\",\"password\":\"strongpass123\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString())
                .get("accessToken").asText();
        mockMvc.perform(get("/api/blood-banks/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/blood-banks/{id}", bankId)).andExpect(status().isOk());

        // Admin receives a de-duplicated registration notification (in-app only).
        String notifications = mockMvc.perform(get("/api/notifications?size=50")
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        org.junit.jupiter.api.Assertions.assertTrue(notifications.contains("Pending Bank"));

        // No public administrator registration.
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"sneaky.admin@example.com\",\"password\":\"strongpass123\","
                                + "\"fullName\":\"Sneaky\",\"phone\":\"9876500004\",\"role\":\"admin\"}"))
                .andExpect(status().isForbidden());

        // Non-admin cannot open the approval queue.
        String patient = login("patient@bloodbridge.org");
        mockMvc.perform(get("/api/admin/registrations/pending")
                        .header("Authorization", "Bearer " + patient))
                .andExpect(status().isForbidden());
    }

    @Test
    void institutionRegistrationRequiresDistrictAndMatchingConfirmation() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"nodistrict@example.com\",\"password\":\"strongpass123\","
                                + "\"confirmPassword\":\"different123\",\"phone\":\"9876500005\","
                                + "\"fullName\":\"No District\",\"role\":\"hospital\","
                                + "\"institutionName\":\"No District Hospital\",\"registrationNumber\":\"MH-ND-1\","
                                + "\"address\":\"3 Test Road\",\"city\":\"Kolkata\",\"state\":\"West Bengal\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void loginResponseExposesRoleForEachPortalAndRejectsInvalidCredentials() throws Exception {
        // Role is serialized by Role.getLabel() (@JsonValue), e.g. "admin", "government_blood_bank".
        assertLoginRole("admin@bloodbridge.org", "admin");
        assertLoginRole("patient@bloodbridge.org", "patient");
        assertLoginRole("hospital@bloodbridge.org", "hospital");
        assertLoginRole("govbank@bloodbridge.org", "government_blood_bank");
        assertLoginRole("privatebank@bloodbridge.org", "private_blood_bank");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@bloodbridge.org\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void healthEndpointIsPublicAndExposesNoSecrets() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("blood-donation"))
                .andExpect(jsonPath("$.timestamp").exists())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.datasource").doesNotExist());
    }

    @Test
    void publicBloodAvailabilityIsAggregateOnlyAndNeedsNoLogin() throws Exception {
        mockMvc.perform(get("/api/inventory/public-availability"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAvailableUnits").isNumber())
                .andExpect(jsonPath("$.byBloodGroup").isMap())
                .andExpect(jsonPath("$.asOf").exists())
                // Aggregate only: no facility, batch, transaction or patient fields.
                .andExpect(jsonPath("$.content").doesNotExist())
                .andExpect(jsonPath("$.bloodBankName").doesNotExist())
                .andExpect(jsonPath("$.batchNumber").doesNotExist())
                .andExpect(jsonPath("$.clinicalReleaseNote").doesNotExist())
                .andExpect(jsonPath("$.patientName").doesNotExist());
    }

    @Test
    void passwordlessLoginWorksForAllFiveRoles() throws Exception {
        String[][] accounts = {
                {"admin@bloodbridge.org", "admin"},
                {"patient@bloodbridge.org", "patient"},
                {"hospital@bloodbridge.org", "hospital"},
                {"govbank@bloodbridge.org", "government_blood_bank"},
                {"privatebank@bloodbridge.org", "private_blood_bank"},
        };
        for (String[] account : accounts) {
            String code = requestCode(account[0], account[1]);
            String response = mockMvc.perform(post("/api/auth/otp/verify")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + account[0] + "\",\"role\":\"" + account[1]
                                    + "\",\"code\":\"" + code + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.accessToken", not(emptyOrNullString())))
                    .andExpect(jsonPath("$.user.role").value(account[1]))
                    .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                    .andReturn().getResponse().getContentAsString();
            String token = mapper.readTree(response).get("accessToken").asText();
            mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.email").value(account[0]));
        }
    }

    @Test
    void passwordlessCodeIsSingleUseAndLogoutRevokesSession() throws Exception {
        String code = requestCode("patient@bloodbridge.org", "patient");
        String verifyBody = "{\"email\":\"patient@bloodbridge.org\",\"role\":\"patient\",\"code\":\"" + code + "\"}";
        String response = mockMvc.perform(post("/api/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON).content(verifyBody))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String token = mapper.readTree(response).get("accessToken").asText();

        // The same code cannot be replayed.
        mockMvc.perform(post("/api/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON).content(verifyBody))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/blood-requests/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/logout").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void passwordlessRejectsWrongCodeWrongRoleAndUnknownEmail() throws Exception {
        String code = requestCode("patient@bloodbridge.org", "patient");
        String wrong = "000000".equals(code) ? "111111" : "000000";
        mockMvc.perform(post("/api/auth/otp/verify").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"patient@bloodbridge.org\",\"role\":\"patient\",\"code\":\"" + wrong + "\"}"))
                .andExpect(status().isUnauthorized());

        // Selecting Admin never grants admin rights to a patient account.
        String adminCode = requestCode("patient@bloodbridge.org", "admin");
        mockMvc.perform(post("/api/auth/otp/verify").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"patient@bloodbridge.org\",\"role\":\"admin\",\"code\":\"" + adminCode + "\"}"))
                .andExpect(status().isUnauthorized());

        String unknownCode = requestCode("nobody@example.com", "patient");
        mockMvc.perform(post("/api/auth/otp/verify").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"nobody@example.com\",\"role\":\"patient\",\"code\":\"" + unknownCode + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void expiredPasswordlessCodeIsRejected() throws Exception {
        String code = requestCode("hospital@bloodbridge.org", "hospital");
        var otps = otpRepository.findByEmailIgnoreCaseAndRoleAndConsumedFalseOrderByCreatedAtDesc(
                "hospital@bloodbridge.org", Blood.Donation.entity.Role.HOSPITAL);
        var otp = otps.get(0);
        otp.setExpiresAt(java.time.LocalDateTime.now().minusMinutes(1));
        otpRepository.save(otp);

        mockMvc.perform(post("/api/auth/otp/verify").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"hospital@bloodbridge.org\",\"role\":\"hospital\",\"code\":\"" + code + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void pendingInstitutionCannotUsePasswordlessLogin() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"otp.pending.hospital@example.com\",\"password\":\"strongpass123\","
                                + "\"confirmPassword\":\"strongpass123\",\"phone\":\"9876500099\","
                                + "\"fullName\":\"OTP Pending\",\"role\":\"hospital\","
                                + "\"institutionName\":\"OTP Pending Hospital\",\"registrationNumber\":\"MH-OTP-1\","
                                + "\"address\":\"1 OTP Road\",\"city\":\"Kolkata\",\"district\":\"Kolkata\","
                                + "\"state\":\"West Bengal\",\"contactPhone\":\"9876500099\","
                                + "\"contactEmail\":\"otp.pending.hospital@example.com\"}"))
                .andExpect(status().isCreated());

        String code = requestCode("otp.pending.hospital@example.com", "hospital");
        mockMvc.perform(post("/api/auth/otp/verify").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"otp.pending.hospital@example.com\",\"role\":\"hospital\",\"code\":\"" + code + "\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message", containsString("not active yet")));
    }

    private String requestCode(String email, String role) throws Exception {
        String response = mockMvc.perform(post("/api/auth/otp/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"role\":\"" + role + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").exists())
                .andReturn().getResponse().getContentAsString();
        String code = mapper.readTree(response).get("devCode").asText();
        org.junit.jupiter.api.Assertions.assertNotNull(code, "test profile returns the code");
        return code;
    }

    @Test
    void publicDirectoryEndpointsExposeAggregatesWithoutPrivateData() throws Exception {
        mockMvc.perform(get("/api/facilities/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hospitals.total").isNumber())
                .andExpect(jsonPath("$.hospitals.verified").isNumber())
                .andExpect(jsonPath("$.hospitals.pending").isNumber())
                .andExpect(jsonPath("$.bloodBanks.total").isNumber())
                .andExpect(jsonPath("$.districts").isArray())
                .andExpect(jsonPath("$.districtBreakdown").isArray());
        mockMvc.perform(get("/api/facilities/directory?size=5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());
    }

    @Test
    void malformedBearerTokenIsRejected() throws Exception {
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer not-a-real-token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void nonAdminCannotListUsers() throws Exception {
        String patient = login("patient@bloodbridge.org");
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + patient))
                .andExpect(status().isForbidden());
    }

    @Test
    void invalidBloodRequestSubmissionIsRejected() throws Exception {
        String patient = login("patient@bloodbridge.org");
        mockMvc.perform(post("/api/blood-requests")
                        .header("Authorization", "Bearer " + patient)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"component\":\"Whole Blood\",\"requiredUnits\":1}"))
                .andExpect(status().isBadRequest());
    }

    private void assertLoginRole(String email, String expectedRole) throws Exception {
        String body = "{\"email\":\"" + email + "\",\"password\":\"demo123\"}";
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken", not(emptyOrNullString())))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresInSeconds", greaterThan(0)))
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.fullName", not(emptyOrNullString())))
                .andExpect(jsonPath("$.user.role").value(expectedRole))
                .andExpect(jsonPath("$.user.accountStatus").value("ACTIVE"))
                .andExpect(jsonPath("$.user.id").exists())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.user.password").doesNotExist());
    }

    private String login(String email) throws Exception {
        String body = "{\"email\":\"" + email + "\",\"password\":\"demo123\"}";
        String response = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return mapper.readTree(response).get("accessToken").asText();
    }
}
