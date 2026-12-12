#include "server.h"
#include "handlers/auth.h"
#include "handlers/blood_bank.h"
#include "handlers/inventory.h"
#include "handlers/blood_request.h"
#include "handlers/hospital.h"
#include "handlers/patient.h"
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    /* Register all routes */
    auth_routes();
    blood_bank_routes();
    inventory_routes();
    blood_request_routes();
    hospital_routes();
    patient_routes();

    /* Start server on port 8080 */
    server_start(8080);

    return 0;
}