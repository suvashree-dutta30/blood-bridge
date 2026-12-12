#include "auth.h"
#include "db.h"
#include "json.h"
#include "../cjson/cjson.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static int handle_register(int client_sock, const char *method,
                           const char *path, const char *body,
                           const char *auth_header) {
    (void)auth_header;
    cJSON *req = json_parse_body(body);
    if (!req) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Invalid JSON"));
        json_send(client_sock, 400, err);
        cJSON_Delete(err);
        return 0;
    }

    const char *email = json_get_string(req, "email");
    const char *password = json_get_string(req, "password");
    const char *full_name = json_get_string(req, "fullName");
    const char *role = json_get_string(req, "role");

    if (!email || !password || !full_name || !role) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Missing required fields"));
        cJSON_AddItemToObject(err, "message", cJSON_CreateString("email, password, fullName, role required"));
        json_send(client_sock, 400, err);
        cJSON_Delete(req);
        cJSON_Delete(err);
        return 0;
    }

    /* Hash password with BCrypt */
    char hash[128];
    if (auth_hash_password(password, hash, sizeof(hash)) != 0) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Hash failed"));
        json_send(client_sock, 500, err);
        cJSON_Delete(req);
        cJSON_Delete(err);
        return 0;
    }

    /* Role-based account status: PATIENT=active(1), others=pending(0) */
    int account_status = (strcmp(role, "patient") == 0) ? 1 : 0;

    int user_id = auth_register(email, hash, full_name, role, account_status);
    if (user_id < 0) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Registration failed"));
        cJSON_AddItemToObject(err, "message", cJSON_CreateString("Email may already exist"));
        json_send(client_sock, 409, err);
        cJSON_Delete(req);
        cJSON_Delete(err);
        return 0;
    }

    cJSON *resp = cJSON_CreateObject();
    cJSON_AddItemToObject(resp, "id", cJSON_CreateNumber((double)user_id));
    cJSON_AddItemToObject(resp, "email", cJSON_CreateString(email));
    cJSON_AddItemToObject(resp, "fullName", cJSON_CreateString(full_name));
    cJSON_AddItemToObject(resp, "role", cJSON_CreateString(role));
    cJSON_AddItemToObject(resp, "accountStatus", cJSON_CreateString(account_status == 1 ? "ACTIVE" : "PENDING_APPROVAL"));
    json_send(client_sock, 201, resp);
    cJSON_Delete(req);
    cJSON_Delete(resp);
    return 0;
}

static int handle_login(int client_sock, const char *method,
                        const char *path, const char *body,
                        const char *auth_header) {
    (void)auth_header;
    cJSON *req = json_parse_body(body);
    if (!req) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Invalid JSON"));
        json_send(client_sock, 400, err);
        cJSON_Delete(err);
        return 0;
    }

    const char *email = json_get_string(req, "email");
    const char *password = json_get_string(req, "password");

    if (!email || !password) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Missing email or password"));
        json_send(client_sock, 400, err);
        cJSON_Delete(req);
        cJSON_Delete(err);
        return 0;
    }

    int user_id = auth_login(email, password);
    if (user_id < 0) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Invalid credentials"));
        json_send(client_sock, 401, err);
        cJSON_Delete(req);
        cJSON_Delete(err);
        return 0;
    }

    /* Generate opaque token */
    char raw_token[44];
    auth_generate_token(raw_token, sizeof(raw_token));

    char token_hash[128];
    auth_hash_token(raw_token, token_hash, sizeof(token_hash));

    /* Store token in DB (24h TTL) */
    if (auth_store_token(user_id, token_hash, 24) != 0) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Token storage failed"));
        json_send(client_sock, 500, err);
        cJSON_Delete(req);
        cJSON_Delete(err);
        return 0;
    }

    cJSON *resp = cJSON_CreateObject();
    cJSON_AddItemToObject(resp, "accessToken", cJSON_CreateString(raw_token));
    cJSON_AddItemToObject(resp, "tokenType", cJSON_CreateString("Bearer"));
    cJSON_AddItemToObject(resp, "expiresInSeconds", cJSON_CreateNumber(86400.0));

    cJSON *user = cJSON_CreateObject();
    cJSON_AddItemToObject(user, "id", cJSON_CreateNumber((double)user_id));
    cJSON_AddItemToObject(user, "email", cJSON_CreateString(email));
    cJSON_AddItemToObject(resp, "user", user);

    json_send(client_sock, 200, resp);
    cJSON_Delete(req);
    cJSON_Delete(resp);
    return 0;
}

static int handle_me(int client_sock, const char *method,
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

    const char *token = auth_header + 7;
    int user_id = auth_validate_token(token);
    if (user_id < 0) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Invalid or expired token"));
        json_send(client_sock, 401, err);
        cJSON_Delete(err);
        return 0;
    }

    /* Fetch user profile */
    MYSQL *conn = db_connect();
    if (!conn) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("DB error"));
        json_send(client_sock, 500, err);
        cJSON_Delete(err);
        return 0;
    }

    char query[256];
    snprintf(query, sizeof(query),
        "SELECT email, full_name, role, account_status FROM bb_users WHERE id=%d LIMIT 1",
        user_id);

    MYSQL_RES *res = db_query(conn, "%s", query);
    if (!res) {
        db_close(conn);
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Query failed"));
        json_send(client_sock, 500, err);
        cJSON_Delete(err);
        return 0;
    }

    MYSQL_ROW row = mysql_fetch_row(res);
    if (!row) {
        mysql_free_result(res);
        db_close(conn);
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("User not found"));
        json_send(client_sock, 404, err);
        cJSON_Delete(err);
        return 0;
    }

    cJSON *resp = cJSON_CreateObject();
    cJSON_AddItemToObject(resp, "id", cJSON_CreateNumber((double)user_id));
    cJSON_AddItemToObject(resp, "email", cJSON_CreateString(row[0] ? row[0] : ""));
    cJSON_AddItemToObject(resp, "fullName", cJSON_CreateString(row[1] ? row[1] : ""));
    cJSON_AddItemToObject(resp, "role", cJSON_CreateString(row[2] ? row[2] : ""));
    cJSON_AddItemToObject(resp, "accountStatus", cJSON_CreateString(row[3] && atoi(row[3]) == 1 ? "ACTIVE" : "PENDING_APPROVAL"));

    mysql_free_result(res);
    db_close(conn);
    json_send(client_sock, 200, resp);
    cJSON_Delete(resp);
    return 0;
}

static int handle_logout(int client_sock, const char *method,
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

    const char *token = auth_header + 7;
    int user_id = auth_validate_token(token);
    if (user_id >= 0) auth_logout(user_id);

    cJSON *resp = cJSON_CreateObject();
    cJSON_AddItemToObject(resp, "message", cJSON_CreateString("Logged out"));
    json_send(client_sock, 200, resp);
    cJSON_Delete(resp);
    return 0;
}

/* Route registration */
void auth_routes(void) {
    server_register_route("POST", "/api/auth/register", handle_register);
    server_register_route("POST", "/api/auth/login", handle_login);
    server_register_route("GET", "/api/auth/me", handle_me);
    server_register_route("POST", "/api/auth/logout", handle_logout);
}