#include "db.h"
#include "json.h"
#include "../cjson/cjson.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int handle_blood_groups(int client_sock, const char *method,
                               const char *path, const char *body,
                               const char *auth_header) {
    (void)method; (void)path; (void)body; (void)auth_header;

    const char *groups[] = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"};
    cJSON *arr = cJSON_CreateArray();
    for (int i = 0; i < 8; i++) {
        cJSON_AddItemToArray(arr, cJSON_CreateString(groups[i]));
    }

    cJSON *resp = cJSON_CreateObject();
    cJSON_AddItemToObject(resp, "content", arr);
    json_send(client_sock, 200, resp);
    cJSON_Delete(resp);
    return 0;
}

void patient_routes(void) {
    server_register_route("GET", "/api/patients/blood-groups", handle_blood_groups);
}