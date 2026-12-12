#include "json.h"
#include <string.h>

void json_add_string(cJSON *obj, const char *key, const char *val) {
    if (val) cJSON_AddItemToObject(obj, key, cJSON_CreateString(val));
}

void json_add_int(cJSON *obj, const char *key, int val) {
    cJSON_AddItemToObject(obj, key, cJSON_CreateNumber((double)val));
}

void json_add_bool(cJSON *obj, const char *key, int b) {
    cJSON_AddItemToObject(obj, key, cJSON_CreateBool(b));
}

const char *json_get_string(cJSON *obj, const char *key) {
    cJSON *item = cJSON_GetObjectItem(obj, key);
    return item ? item->valuestring : NULL;
}

int json_get_int(cJSON *obj, const char *key, int default_val) {
    cJSON *item = cJSON_GetObjectItem(obj, key);
    return item ? item->valueint : default_val;
}

/* Send a JSON response */
int json_send(int client_sock, int status_code, cJSON *body) {
    char *json = cJSON_Print(body);
    if (!json) return -1;

    char header[512];
    int header_len = snprintf(header, sizeof(header),
        "HTTP/1.1 %d OK\r\n"
        "Content-Type: application/json\r\n"
        "Content-Length: %zu\r\n"
        "Access-Control-Allow-Origin: http://localhost:5173\r\n"
        "Access-Control-Allow-Headers: Authorization, Content-Type\r\n"
        "Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS\r\n"
        "Connection: close\r\n"
        "\r\n",
        status_code, strlen(json));

    send(client_sock, header, header_len, 0);
    send(client_sock, json, strlen(json), 0);
    cJSON_free(json);
    return 0;
}

cJSON *json_parse_body(const char *body) {
    if (!body) return NULL;
    return cJSON_Parse(body);
}