#ifndef DB_H
#define DB_H

#include <mysql.h>

/* Initialize database connection from environment variables */
MYSQL *db_connect(void);

/* Close database connection */
void db_close(MYSQL *conn);

/* Execute a prepared SELECT query and return MYSQL_RES */
MYSQL_RES *db_query(MYSQL *conn, const char *query, ...);

/* Execute INSERT/UPDATE/DELETE, return affected rows */
my_ulonglong db_exec(MYSQL *conn, const char *query, ...);

/* Get last insert ID */
my_ulonglong db_last_id(MYSQL *conn);

/* Escape a string for SQL (writes to dest, returns length) */
size_t db_escape(MYSQL *conn, char *dest, const char *src);

#endif /* DB_H */