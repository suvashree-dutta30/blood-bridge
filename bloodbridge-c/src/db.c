#include "db.h"
#include <stdlib.h>
#include <string.h>
#include <stdio.h>

MYSQL *db_connect(void) {
    MYSQL *conn = mysql_init(NULL);
    if (!conn) {
        fprintf(stderr, "mysql_init failed\n");
        return NULL;
    }

    const char *host = getenv("DB_HOST");
    const char *port = getenv("DB_PORT");
    const char *user = getenv("DB_USERNAME");
    const char *pass = getenv("DB_PASSWORD");
    const char *name = getenv("DB_NAME");

    if (!host) host = "localhost";
    if (!port) port = "3306";
    if (!user) user = "root";
    if (!pass) pass = "";
    if (!name) name = "bloodbridge_db";

    if (!mysql_real_connect(conn, host, user, pass, name, atoi(port), NULL, 0)) {
        fprintf(stderr, "DB connect failed: %s\n", mysql_error(conn));
        mysql_close(conn);
        return NULL;
    }
    return conn;
}

void db_close(MYSQL *conn) {
    if (conn) mysql_close(conn);
}

MYSQL_RES *db_query(MYSQL *conn, const char *query, ...) {
    char buf[8192];
    va_list args;
    va_start(args, query);
    vsnprintf(buf, sizeof(buf), query, args);
    va_end(args);

    if (mysql_query(conn, buf)) {
        fprintf(stderr, "Query failed: %s\nSQL: %s\n", mysql_error(conn), buf);
        return NULL;
    }
    return mysql_store_result(conn);
}

my_ulonglong db_exec(MYSQL *conn, const char *query, ...) {
    char buf[8192];
    va_list args;
    va_start(args, query);
    vsnprintf(buf, sizeof(buf), query, args);
    va_end(args);

    if (mysql_query(conn, buf)) {
        fprintf(stderr, "Exec failed: %s\nSQL: %s\n", mysql_error(conn), buf);
        return (my_ulonglong)-1;
    }
    return mysql_affected_rows(conn);
}

my_ulonglong db_last_id(MYSQL *conn) {
    return mysql_insert_id(conn);
}

size_t db_escape(MYSQL *conn, char *dest, const char *src) {
    size_t len = strlen(src);
    char *tmp = (char *)malloc(len * 2 + 1);
    size_t escaped = mysql_real_escape_string(conn, tmp, src, len);
    memcpy(dest, tmp, escaped);
    dest[escaped] = '\0';
    free(tmp);
    return escaped;
}