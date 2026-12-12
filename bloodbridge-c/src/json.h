#ifndef JSON_H
#define JSON_H

#include "../cjson/cjson.h"

/* Send a JSON response over a socket */
int json_send(int client_sock, int status_code, cJSON *body);

/* Parse JSON body from an HTTP request */
cJSON *json_parse_body(const char *body);

/* Helper: add string field */
void json_add_string(cJSON *obj, const char *key, const char *val);

/* Helper: add int field */
void json_add_int(cJSON *obj, const char *key, int val);

/* Helper: add bool field */
void json_add_bool(cJSON *obj, const char *key, int b);

/* Helper: get string field from object (returns NULL if missing) */
const char *json_get_string(cJSON *obj, const char *key);

/* Helper: get int field from object */
int json_get_int(cJSON *obj, const char *key, int default_val);

#endif /* JSON_H */