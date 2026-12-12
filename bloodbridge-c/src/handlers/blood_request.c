#include "auth.h"
#include "db.h"
#include "json.h"
#include "../cjson/cjson.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int handle_create(int client_sock, const char *method,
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
    int required_units = json_get_int(req, "requiredUnits", 0);
    const char *priority = json_get_string(req, "priority", "scheduled requirement");
    const char *location = json_get_string(req, "location", "");

    if (!blood_group || !component || required_units < 1) {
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

    char esc_bg[64], esc_comp[64], esc_prio[64], esc_loc[256];
    db_escape(conn, esc_bg, blood_group);
    db_escape(conn, esc_comp, component);
    db_escape(conn, esc_prio, priority);
    db_escape(conn, esc_loc, location);

    char query[1024];
    snprintf(query, sizeof(query),
        "INSERT INTO bb_blood_requests (requester_id, requester_type, blood_group, component, required_units, priority, location, status, request_date) "
        "VALUES (%d, 'patient', '%s', '%s', %d, '%s', '%s', 'PENDING', NOW())",
        user_id, esc_bg, esc_comp, required_units, esc_prio, esc_loc);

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
    cJSON_AddItemToObject(resp, "requesterId", cJSON_CreateNumber((double)user_id));
    cJSON_AddItemToObject(resp, "bloodGroup", cJSON_CreateString(blood_group));
    cJSON_AddItemToObject(resp, "component", cJSON_CreateString(component));
    cJSON_AddItemToObject(resp, "requiredUnits", cJSON_CreateNumber((double)required_units));
    cJSON_AddItemToObject(resp, "priority", cJSON_CreateString(priority));
    cJSON_AddItemToObject(resp, "status", cJSON_CreateString("PENDING"));
    json_send(client_sock, 201, resp);
    cJSON_Delete(req);
    cJSON_Delete(resp);
    return 0;
}

static int handle_my_requests(int client_sock, const char *method,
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
        "SELECT id, blood_group, component, required_units, priority, status, request_date FROM bb_blood_requests WHERE requester_id=%d ORDER BY request_date DESC",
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
            cJSON_AddItemToObject(obj, "requiredUnits", cJSON_CreateNumber(atoi(row[3] ? row[3] : "0")));
            cJSON_AddItemToObject(obj, "priority", cJSON_CreateString(row[4] ? row[4] : ""));
            cJSON_AddItemToObject(obj, "status", cJSON_CreateString(row[5] ? row[5] : ""));
            cJSON_AddItemToObject(obj, "requestDate", cJSON_CreateString(row[6] ? row[6] : ""));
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

static int handle_queue(int client_sock, const char *method,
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
        "SELECT id, blood_group, component, required_units, priority, request_date FROM bb_blood_requests WHERE status IN ('PENDING','UNDER_REVIEW') ORDER BY FIELD(priority,'critical emergency','urgent','planned operation','scheduled requirement'), request_date ASC");

    cJSON *arr = cJSON_CreateArray();
    if (res) {
        MYSQL_ROW row;
        int pos = 1;
        while ((row = mysql_fetch_row(res))) {
            cJSON *obj = cJSON_CreateObject();
            cJSON_AddItemToObject(obj, "requestId", cJSON_CreateNumber(atoi(row[0] ? row[0] : "0")));
            cJSON_AddItemToObject(obj, "bloodGroup", cJSON_CreateString(row[1] ? row[1] : ""));
            cJSON_AddItemToObject(obj, "component", cJSON_CreateString(row[2] ? row[2] : ""));
            cJSON_AddItemToObject(obj, "requiredUnits", cJSON_CreateNumber(atoi(row[3] ? row[3] : "0")));
            cJSON_AddItemToObject(obj, "priority", cJSON_CreateString(row[4] ? row[4] : ""));
            cJSON_AddItemToObject(obj, "queuePosition", cJSON_CreateNumber((double)pos++));
            cJSON_AddItemToArray(arr, obj);
        }
        mysql_free_result(res);
    }
    db_close(conn);
    json_send(client_sock, 200, arr);
    cJSON_Delete(arr);
    return 0;
}

void blood_request_routes(void) {
    server_register_route("POST", "/api/blood-requests", handle_create);
    server_register_route("GET", "/api/blood-requests/me", handle_my_requests);
    server_register_route("GET", "/api/blood-requests/queue", handle_queue);
}