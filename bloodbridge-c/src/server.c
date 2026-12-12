#include "server.h"
#include "auth.h"
#include "json.h"
#include "../cjson/cjson.h"
#include <arpa/inet.h>
#include <netinet/in.h>
#include <pthread.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

#define MAX_ROUTES 128
#define BUF_SIZE 65536

typedef struct {
    char method[16];
    char path[256];
    route_handler handler;
} route_entry;

static route_entry routes[MAX_ROUTES];
static int route_count = 0;
static int server_sock = -1;

void server_register_route(const char *method, const char *path,
                           route_handler handler) {
    if (route_count >= MAX_ROUTES) return;
    strncpy(routes[route_count].method, method, sizeof(routes[route_count].method) - 1);
    strncpy(routes[route_count].path, path, sizeof(routes[route_count].path) - 1);
    routes[route_count].handler = handler;
    route_count++;
}

/* Simple path match: supports /users/:id style params */
static int path_matches(const char *pattern, const char *path) {
    while (*pattern && *path) {
        if (*pattern == ':') {
            /* Skip to next / in path */
            while (*path && *path != '/') path++;
            pattern++;
        } else if (*pattern != *path) {
            return 0;
        } else {
            pattern++; path++;
        }
    }
    return (*pattern == '\0' || *pattern == '/') && (*path == '\0' || *path == '/');
}

/* Extract path params (simple: just finds values after /) */
static const char *get_path_param(const char *pattern, const char *path, int param_index) {
    int idx = 0;
    while (*pattern && *path) {
        if (*pattern == ':') {
            if (idx == param_index) return path;
            idx++;
            while (*path && *path != '/') path++;
            pattern++;
        } else if (*pattern != *path) {
            return NULL;
        } else {
            pattern++; path++;
        }
    }
    return NULL;
}

/* Read all data from socket until end of headers or Content-Length */
static int read_request(int sock, char *buf, size_t buf_size) {
    size_t total = 0;
    while (total < buf_size - 1) {
        ssize_t n = recv(sock, buf + total, buf_size - total - 1, 0);
        if (n <= 0) break;
        total += n;
        buf[total] = '\0';
        /* Check if we have complete headers */
        if (strstr(buf, "\r\n\r\n")) break;
    }
    return (int)total;
}

static void *handle_client(void *arg) {
    int client_sock = *(int *)arg;
    free(arg);

    char buf[BUF_SIZE];
    int len = read_request(client_sock, buf, sizeof(buf));
    if (len <= 0) { close(client_sock); return NULL; }

    /* Parse request line: METHOD PATH HTTP/1.1 */
    char method[16] = {0};
    char path[256] = {0};
    sscanf(buf, "%15s %255s", method, path);

    /* Parse headers */
    char auth_header[256] = {0};
    char *headers = strstr(buf, "\r\n");
    if (headers) {
        headers += 2;
        char *auth = strstr(headers, "Authorization:");
        if (auth) {
            auth += 16;
            while (*auth == ' ') auth++;
            char *end = strstr(auth, "\r\n");
            if (end) {
                size_t auth_len = (size_t)(end - auth);
                if (auth_len < sizeof(auth_header) - 1) {
                    memcpy(auth_header, auth, auth_len);
                    auth_header[auth_len] = '\0';
                }
            }
        }
    }

    /* Extract body */
    char *body = strstr(buf, "\r\n\r\n");
    if (body) body += 4;

    /* CORS preflight */
    if (strcmp(method, "OPTIONS") == 0) {
        const char *resp =
            "HTTP/1.1 200 OK\r\n"
            "Access-Control-Allow-Origin: http://localhost:5173\r\n"
            "Access-Control-Allow-Headers: Authorization, Content-Type\r\n"
            "Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS\r\n"
            "Content-Length: 0\r\n"
            "Connection: close\r\n"
            "\r\n";
        send(client_sock, resp, strlen(resp), 0);
        close(client_sock);
        return NULL;
    }

    /* Find matching route */
    int handled = 0;
    for (int i = 0; i < route_count; i++) {
        if (strcmp(routes[i].method, method) == 0 &&
            path_matches(routes[i].path, path)) {
            routes[i].handler(client_sock, method, path, body,
                              strlen(auth_header) > 0 ? auth_header : NULL);
            handled = 1;
            break;
        }
    }

    if (!handled) {
        cJSON *err = cJSON_CreateObject();
        cJSON_AddItemToObject(err, "error", cJSON_CreateString("Not found"));
        cJSON_AddItemToObject(err, "message", cJSON_CreateString("Endpoint not found"));
        json_send(client_sock, 404, err);
        cJSON_Delete(err);
    }

    close(client_sock);
    return NULL;
}

void server_start(int port) {
    struct sockaddr_in addr;
    server_sock = socket(AF_INET, SOCK_STREAM, 0);
    if (server_sock < 0) {
        perror("socket");
        exit(1);
    }

    int opt = 1;
    setsockopt(server_sock, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));

    memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = INADDR_ANY;
    addr.sin_port = htons(port);

    if (bind(server_sock, (struct sockaddr *)&addr, sizeof(addr)) < 0) {
        perror("bind");
        exit(1);
    }

    if (listen(server_sock, 128) < 0) {
        perror("listen");
        exit(1);
    }

    printf("Server listening on port %d\n", port);

    while (1) {
        int *client_sock = (int *)malloc(sizeof(int));
        *client_sock = accept(server_sock, NULL, NULL);
        if (*client_sock < 0) { free(client_sock); continue; }

        pthread_t tid;
        pthread_create(&tid, NULL, handle_client, client_sock);
        pthread_detach(tid);
    }
}