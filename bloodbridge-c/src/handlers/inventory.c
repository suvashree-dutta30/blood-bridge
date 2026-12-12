#include "auth.h"
#include "db.h"
#include "json.h"
#include "../cjson/cjson.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int handle_add_stock(int client_sock, const char *method,
                            const char *path, const char *body,
                            const char *auth_header) {
    (void)method; (void)path;
    if (!auth_header || strncmp(auth_header, "Bearer ", 7) != 0) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Missing token"));
        json_send(client_sock, 401, err);
        cJSON_Delete(err);
        return 0;
    }

    int user_id = auth_validate_token(auth_header + 7);
    if (user_id < 0) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Invalid token"));
        json_send(client_sock, 401, err);
        cJSON_Delete(err);
        return 0;
    }

    cJSON *req = json_parse_body(body);
    if (!req) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Invalid JSON"));
        json_send(client_sock, 400, err);
        cJSON_Delete(err);
        return 0;
    }

    const char *blood_group = json_get_string(req, "bloodGroup");
    const char *component = json_get_string(req, "component");
    const char *batch_number = json_get_string(req, "batchNumber");
    int units = json_get_int(req, "units", 0);

    if (!blood_group || !component || !batch_number || units < 1) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Missing or invalid fields"));
        cJSON_Delete(req);
        cJSON_Delete(err);
        return 0;
    }

    MYSQL *conn = db_connect();
    if (!conn) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("DB error"));
        json_send(client_sock, 500, err);
        cJSON_Delete(req);
        cJSON_Delete(err);
        return 0;
    }

    char esc_bg[64], esc_comp[64], esc_batch[128];
    db_escape(conn, esc_bg, blood_group);
    db_escape(conn, esc_comp, component);
    db_escape(conn, esc_batch, batch_number);

    char query[1024];
    snprintf(query, sizeof(query),
        "INSERT INTO bb_inventory (blood_bank_id, blood_group, component, batch_number, total_units, available_units, status, created_at, last_updated) "
        "VALUES (%d, '%s', '%s', '%s', %d, %d, 'AVAILABLE', NOW(), NOW())",
        user_id, esc_bg, esc_comp, esc_batch, units, units);

    if (db_exec(conn, "%s", query) == (my_ulonglong)-1) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Insert failed"));
        json_send(client_sock, 500, err);
        cJSON_Delete(req);
        cJSON_Delete(err);
        db_close(conn);
        return 0;
    }

    int new_id = (int)db_last_id(conn);
    db_close(conn);

    cJSON *resp = cJSON_CreateObject();
    cJSON_AddItemToObject(resp, "id", cJSON_CreateNumber((double)new_id));
    cJSON_AddItemToObject(resp, "bloodGroup", cJSON_CreateString(blood_group));
    cJSON_AddItemToObject(resp, "component", cJSON_CreateString(component));
    cJSON_AddItemToObject(resp, "batchNumber", cJSON_CreateString(batch_number));
    cJSON_AddItemToObject(resp, "totalUnits", cJSON_CreateNumber((double)units));
    cJSON_AddItemToObject(resp, "availableUnits", cJSON_CreateNumber((double)units));
    json_send(client_sock, 201, resp);
    cJSON_Delete(req);
    cJSON_Delete(resp);
    return 0;
}

static int handle_my_stock(int client_sock, const char *method,
                           const char *path, const char *body,
                           const char *auth_header) {
    (void)method; (void)path; (void)body;

    if (!auth_header || strncmp(auth_header, "Bearer ", 7) != 0) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Missing token"));
        json_send(client_sock, 401, err);
        cJSON_Delete(err);
        return 0;
    }

    int user_id = auth_validate_token(auth_header + 7);
    if (user_id < 0) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Invalid token"));
        json_send(client_sock, 401, err);
        cJSON_Delete(err);
        return 0;
    }

    MYSQL *conn = db_connect();
    if (!conn) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("DB error"));
        json_send(client_sock, 500, err);
        cJSON_Delete(err);
        return 0;
    }

    char query[512];
    snprintf(query, sizeof(query),
        "SELECT id, blood_group, component, batch_number, total_units, available_units, reserved_units, status FROM bb_inventory WHERE blood_bank_id=%d ORDER BY last_updated DESC",
        user_id);

    MYSQL_RES *res = db_query(conn, "%s", query);
    cJSON *arr = cJSON_CreateArray();
    if (res) {
        MYSQL_ROW row;
        while ((row = mysql_fetch_row(res))) {
            cJSON *obj = cJSON_CreateObject();
            cJSON_AddItemToObject(obj, "id", cJSON_CreateNumber(atoi(row[0] ? row[0] : "0")));
            cJSON_AddItemToObject(obj, "bloodGroup", cJSON_CreateString(row[1] ? row[1] : ""));
            cJSON_AddItemToObject(obj, "component", cJSON_CreateString(row[2] ? row[2] : ""));
            cJSON_AddItemToObject(obj, "batchNumber", cJSON_CreateString(row[3] ? row[3] : ""));
            cJSON_AddItemToObject(obj, "totalUnits", cJSON_CreateNumber(atoi(row[4] ? row[4] : "0")));
            cJSON_AddItemToObject(obj, "availableUnits", cJSON_CreateNumber(atoi(row[5] ? row[5] : "0")));
            cJSON_AddItemToObject(obj, "reservedUnits", cJSON_CreateNumber(atoi(row[6] ? row[6] : "0")));
            cJSON_AddItemToObject(obj, "status", cJSON_CreateString(row[7] ? row[7] : ""));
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

static int handle_shared_stock(int client_sock, const char *method,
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
        "SELECT id, blood_bank_id, blood_group, component, batch_number, total_units, available_units, reserved_units, status FROM bb_inventory WHERE available_units > 0 AND status='AVAILABLE' ORDER BY last_updated DESC");

    cJSON *arr = cJSON_CreateArray();
    if (res) {
        MYSQL_ROW row;
        while ((row = mysql_fetch_row(res))) {
            cJSON *obj = cJSON_CreateObject();
            cJSON_AddItemToObject(obj, "id", cJSON_CreateNumber(atoi(row[0] ? row[0] : "0")));
            cJSON_AddItemToObject(obj, "bloodBankId", cJSON_CreateNumber(atoi(row[1] ? row[1] : "0")));
            cJSON_AddItemToObject(obj, "bloodGroup", cJSON_CreateString(row[2] ? row[2] : ""));
            cJSON_AddItemToObject(obj, "component", cJSON_CreateString(row[3] ? row[3] : ""));
            cJSON_AddItemToObject(obj, "batchNumber", cJSON_CreateString(row[4] ? row[4] : ""));
            cJSON_AddItemToObject(obj, "totalUnits", cJSON_CreateNumber(atoi(row[5] ? row[5] : "0")));
            cJSON_AddItemToObject(obj, "availableUnits", cJSON_CreateNumber(atoi(row[6] ? row[6] : "0")));
            cJSON_AddItemToObject(obj, "reservedUnits", cJSON_CreateNumber(atoi(row[7] ? row[7] : "0")));
            cJSON_AddItemToObject(obj, "status", cJSON_CreateString(row[8] ? row[8] : ""));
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

void inventory_routes(void) {
    server_register_route("POST", "/api/inventory", handle_add_stock);
    server_register_route("GET", "/api/inventory/me", handle_my_stock);
    server_register_route("GET", "/api/inventory/shared", handle_shared_stock);
}