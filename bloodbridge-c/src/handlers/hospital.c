#include "db.h"
#include "json.h"
#include "../cjson/cjson.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int handle_list(int client_sock, const char *method,
                       const char *path, const char *body,
                       const char *auth_header) {
    (void)method; (void)path; (void)body; (void)auth_header;

    MYSQL *conn = db_connect();
    if (!conn) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("DB error"));
        json_send(client_sock, 500, err);
        cJSON_Delete(err);
        return 0;
    }

    MYSQL_RES *res = db_query(conn,
        "SELECT id, name, registration_number, city, state, verification_status FROM bb_hospitals ORDER BY id");

    cJSON *arr = cJSON_CreateArray();
    if (res) {
        MYSQL_ROW row;
        while ((row = mysql_fetch_row(res))) {
            cJSON *obj = cJSON_CreateObject();
            cJSON_AddItemToObject(obj, "id", cJSON_CreateNumber(atoi(row[0] ? row[0] : "0")));
            cJSON_AddItemToObject(obj, "name", cJSON_CreateString(row[1] ? row[1] : ""));
            cJSON_AddItemToObject(obj, "registrationNumber", cJSON_CreateString(row[2] ? row[2] : ""));
            cJSON_AddItemToObject(obj, "city", cJSON_CreateString(row[3] ? row[3] : ""));
            cJSON_AddItemToObject(obj, "state", cJSON_CreateString(row[4] ? row[4] : ""));
            cJSON_AddItemToObject(obj, "verificationStatus", cJSON_CreateString(row[5] ? row[5] : ""));
            cJSON_AddItemToArray(arr, obj);
        }
        mysql_free_result(res);
    }
    db_close(conn);

    cJSON *resp = cJSON_CreateObject();
    cJSON_AddItemToObject(resp, "content", arr);
    json_send(client_sock, 200, resp);
    cJSON_Delete(resp);
    return 0;
}

void hospital_routes(void) {
    server_register_route("GET", "/api/hospitals", handle_list);
}