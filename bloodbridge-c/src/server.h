#ifndef SERVER_H
#define SERVER_H

#include <stddef.h>

/* Route handler signature */
typedef int (*route_handler)(int client_sock, const char *method,
                             const char *path, const char *body,
                             const char *auth_header);

/* Register a route: method + path pattern -> handler */
void server_register_route(const char *method, const char *path,
                           route_handler handler);

/* Start HTTP server on given port */
void server_start(int port);

#endif /* SERVER_H */