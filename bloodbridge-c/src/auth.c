#include "auth.h"
#include "db.h"
#include <openssl/sha.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

/* BCrypt hash using crypt() with $2a$ */
int auth_hash_password(const char *password, char *output, size_t out_len) {
    /* Generate a random salt */
    char salt[30];
    const char *chars = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    srand((unsigned int)time(NULL));
    for (int i = 0; i < 22; i++) salt[i] = chars[rand() % 64];
    salt[22] = 0;

    /* crypt() with $2a$ prefix produces BCrypt hash */
    const char *result = crypt(password, "$2a$10$");
    if (!result) return -1;
    strncpy(output, result, out_len - 1);
    output[out_len - 1] = '\0';
    return 0;
}

int auth_verify_password(const char *password, const char *hash) {
    const char *result = crypt(password, hash);
    return result && strcmp(result, hash) == 0;
}

void auth_generate_token(char *token, size_t len) {
    static const char *chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    srand((unsigned int)time(NULL) ^ (unsigned int)getpid());
    for (size_t i = 0; i < len - 1; i++) token[i] = chars[rand() % 62];
    token[len - 1] = '\0';
}

void auth_hash_token(const char *raw, char *hex_out, size_t hex_len) {
    unsigned char digest[SHA256_DIGEST_LENGTH];
    SHA256((const unsigned char *)raw, strlen(raw), digest);
    for (int i = 0; i < SHA256_DIGEST_LENGTH; i++) {
        snprintf(hex_out + i * 2, hex_len - i * 2, "%02x", digest[i]);
    }
    hex_out[hex_len - 1] = '\0';
}

int auth_login(const char *email, const char *password) {
    MYSQL *conn = db_connect();
    if (!conn) return -1;

    char esc_email[512];
    db_escape(conn, esc_email, email);

    char query[1024];
    snprintf(query, sizeof(query),
        "SELECT id, password_hash, account_status FROM bb_users WHERE email='%s' LIMIT 1",
        esc_email);

    MYSQL_RES *res = db_query(conn, "%s", query);
    if (!res) { db_close(conn); return -1; }

    MYSQL_ROW row = mysql_fetch_row(res);
    if (!row) { mysql_free_result(res); db_close(conn); return -1; }

    int user_id = atoi(row[0]);
    const char *hash = row[1] ? row[1] : "";
    int status = atoi(row[2] ? row[2] : "0");

    if (!auth_verify_password(password, hash)) {
        mysql_free_result(res);
        db_close(conn);
        return -1;
    }
    if (status != 1) { /* ACTIVE = 1 */
        mysql_free_result(res);
        db_close(conn);
        return -1;
    }

    mysql_free_result(res);
    db_close(conn);
    return user_id;
}

int auth_register(const char *email, const char *password_hash,
                  const char *full_name, const char *role,
                  int account_status) {
    MYSQL *conn = db_connect();
    if (!conn) return -1;

    char esc_email[512], esc_hash[128], esc_name[256], esc_role[64];
    db_escape(conn, esc_email, email);
    db_escape(conn, esc_hash, password_hash);
    db_escape(conn, esc_name, full_name);
    db_escape(conn, esc_role, role);

    char query[1024];
    snprintf(query, sizeof(query),
        "INSERT INTO bb_users (email, password_hash, full_name, role, account_status, created_at, updated_at) "
        "VALUES ('%s','%s','%s','%s',%d, NOW(), NOW())",
        esc_email, esc_hash, esc_name, esc_role, account_status);

    my_ulonglong affected = db_exec(conn, "%s", query);
    if (affected == (my_ulonglong)-1) { db_close(conn); return -1; }

    int new_id = (int)db_last_id(conn);
    db_close(conn);
    return new_id;
}

/* Store an opaque token for a user */
int auth_store_token(int user_id, const char *token_hash, int ttl_hours) {
    MYSQL *conn = db_connect();
    if (!conn) return -1;

    char esc_hash[128];
    db_escape(conn, esc_hash, token_hash);

    char query[1024];
    snprintf(query, sizeof(query),
        "INSERT INTO bb_auth_tokens (token_hash, user_id, expires_at, revoked, created_at) "
        "VALUES ('%s', %d, DATE_ADD(NOW(), INTERVAL %d HOUR), 0, NOW())",
        esc_hash, user_id, ttl_hours);

    my_ulonglong affected = db_exec(conn, "%s", query);
    db_close(conn);
    return (affected == (my_ulonglong)-1) ? -1 : 0;
}

/* Validate a token. Returns user_id or -1. */
int auth_validate_token(const char *raw_token) {
    char hash[128];
    auth_hash_token(raw_token, hash, sizeof(hash));

    MYSQL *conn = db_connect();
    if (!conn) return -1;

    char esc_hash[128];
    db_escape(conn, esc_hash, hash);

    char query[1024];
    snprintf(query, sizeof(query),
        "SELECT t.user_id, u.account_status FROM bb_auth_tokens t "
        "JOIN bb_users u ON u.id = t.user_id "
        "WHERE t.token_hash='%s' AND t.revoked=0 AND t.expires_at > NOW() LIMIT 1",
        esc_hash);

    MYSQL_RES *res = db_query(conn, "%s", query);
    if (!res) { db_close(conn); return -1; }

    MYSQL_ROW row = mysql_fetch_row(res);
    int user_id = -1;
    if (row) {
        int status = atoi(row[1] ? row[1] : "0");
        if (status == 1) user_id = atoi(row[0]);
    }

    mysql_free_result(res);
    db_close(conn);
    return user_id;
}

/* Revoke all tokens for a user (logout) */
void auth_logout(int user_id) {
    MYSQL *conn = db_connect();
    if (!conn) return;
    char query[256];
    snprintf(query, sizeof(query), "UPDATE bb_auth_tokens SET revoked=1 WHERE user_id=%d", user_id);
    db_exec(conn, "%s", query);
    db_close(conn);
}