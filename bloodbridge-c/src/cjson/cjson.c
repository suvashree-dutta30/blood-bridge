/* cJSON implementation (compact subset) */
#include "cjson.h"

static const char *ep;

static const char *parse_value(cJSON *item, const char *value);
static char *print_value(cJSON *item, int depth, int fmt);
static const char *parse_array(cJSON *item, const char *value);
static char *print_array(cJSON *item, int depth, int fmt);
static const char *parse_object(cJSON *item, const char *value);
static char *print_object(cJSON *item, int depth, int fmt);

static int cJSON_strcasecmp(const char *s1, const char *s2) {
    if (!s1) return (s1 == s2) ? 0 : 1;
    if (!s2) return 1;
    for (; tolower(*s1) == tolower(*s2); ++s1, ++s2)
        if (*s1 == '\0') return 0;
    return tolower(*(const unsigned char *)s1) - tolower(*(const unsigned char *)s2);
}

static void *cJSON_malloc(size_t sz) { return malloc(sz); }
static void cJSON_free(void *p) { free(p); }

static char *cJSON_strdup(const char *str) {
    size_t len = strlen(str) + 1;
    char *copy = (char *)cJSON_malloc(len);
    if (copy) memcpy(copy, str, len);
    return copy;
}

static const char *skip(const char *in) {
    while (in && *in && (unsigned char)*in <= 32) in++;
    return in;
}

static cJSON *cJSON_New_Item(void) {
    cJSON *node = (cJSON *)cJSON_malloc(sizeof(cJSON));
    if (node) memset(node, 0, sizeof(cJSON));
    return node;
}

cJSON *cJSON_CreateObject(void) {
    cJSON *item = cJSON_New_Item();
    if (item) item->type = cJSON_Object;
    return item;
}

cJSON *cJSON_CreateArray(void) {
    cJSON *item = cJSON_New_Item();
    if (item) item->type = cJSON_Array;
    return item;
}

cJSON *cJSON_CreateString(const char *string) {
    cJSON *item = cJSON_New_Item();
    if (item) {
        item->type = cJSON_String;
        item->valuestring = cJSON_strdup(string);
    }
    return item;
}

cJSON *cJSON_CreateNumber(double num) {
    cJSON *item = cJSON_New_Item();
    if (item) {
        item->type = cJSON_Number;
        item->valuedouble = num;
        item->valueint = (int)num;
    }
    return item;
}

cJSON *cJSON_CreateBool(int b) {
    cJSON *item = cJSON_New_Item();
    if (item) {
        item->type = b ? cJSON_True : cJSON_False;
    }
    return item;
}

cJSON *cJSON_CreateNull(void) {
    cJSON *item = cJSON_New_Item();
    if (item) item->type = cJSON_NULL;
    return item;
}

void cJSON_AddItemToArray(cJSON *array, cJSON *item) {
    cJSON *c = array->child;
    if (!c) { array->child = item; }
    else {
        while (c && c->next) c = c->next;
        c->next = item; item->prev = c;
    }
}

void cJSON_AddItemToObject(cJSON *object, const char *string, cJSON *item) {
    if (!item) return;
    if (item->valuestring) cJSON_free(item->valuestring);
    item->valuestring = cJSON_strdup(string);
    cJSON_AddItemToArray(object, item);
}

void cJSON_Delete(cJSON *c) {
    cJSON *next;
    while (c) {
        next = c->next;
        if (c->child) cJSON_Delete(c->child);
        if (c->valuestring) cJSON_free(c->valuestring);
        cJSON_free(c);
        c = next;
    }
}

static const char *parse_string(cJSON *item, const char *str) {
    const char *ptr = str + 1;
    char *out = (char *)cJSON_malloc(65536), *out_ptr = out;
    if (!out) { ep = "alloc"; return 0; }
    while (*ptr != '"' && *ptr) {
        if (*ptr == '\\') {
            ptr++;
            switch (*ptr) {
                case '"': *out_ptr++ = '"'; break;
                case '\\': *out_ptr++ = '\\'; break;
                case '/': *out_ptr++ = '/'; break;
                case 'b': *out_ptr++ = '\b'; break;
                case 'f': *out_ptr++ = '\f'; break;
                case 'n': *out_ptr++ = '\n'; break;
                case 'r': *out_ptr++ = '\r'; break;
                case 't': *out_ptr++ = '\t'; break;
                default: break;
            }
            ptr++;
        } else {
            *out_ptr++ = *ptr++;
        }
    }
    *out_ptr = 0;
    item->valuestring = out;
    item->type = cJSON_String;
    return ptr + 1;
}

static const char *parse_number(cJSON *item, const char *str) {
    double n = 0, scale = 0;
    int subscale = 0, signneg = 0, scalepos = 0;
    const char *ptr = str;

    if (*ptr == '-') { signneg = 1; ptr++; }
    if (*ptr == '0') ptr++;
    else {
        while (*ptr >= '0' && *ptr <= '9') {
            n = n * 10 + (*ptr - '0');
            ptr++;
        }
    }
    if (*ptr == '.') {
        ptr++;
        while (*ptr >= '0' && *ptr <= '9') {
            n = n * 10 + (*ptr - '0');
            scale--;
            ptr++;
        }
    }
    if (*ptr == 'E' || *ptr == 'e') {
        ptr++;
        if (*ptr == '+') ptr++;
        else if (*ptr == '-') { signneg = 1; ptr++; }
        while (*ptr >= '0' && *ptr <= '9') {
            subscale = subscale * 10 + (*ptr - '0');
            ptr++;
        }
    }
    n = signneg ? -n : n;
    if (scale) {
        while (scale) {
            if (scale > 0) { n *= 10; scale--; }
            else { n /= 10; scale++; }
        }
    }
    while (subscale) {
        if (subscale > 0) { n /= 10; subscale--; }
        else { n *= 10; subscale++; }
    }
    item->valuedouble = n;
    item->valueint = (int)n;
    item->type = cJSON_Number;
    return ptr;
}

static int cJSON_Insert(cJSON *array, cJSON *item) {
    cJSON *c = array->child;
    if (!c) { array->child = item; return 0; }
    while (c && c->next) c = c->next;
    c->next = item; item->prev = c;
    return 0;
}

static const char *parse_array(cJSON *item, const char *str) {
    cJSON *child;
    if (*str != '[') { ep = "array"; return 0; }
    item->type = cJSON_Array;
    str = skip(str + 1);
    if (*str == ']') return str + 1;
    child = cJSON_New_Item();
    if (!item->child) item->child = child;
    str = skip(parse_value(child, str));
    while (*str == ',') {
        cJSON *new_item = cJSON_New_Item();
        if (!new_item) return 0;
        cJSON_Insert(item, new_item);
        str = skip(parse_value(new_item, str + 1));
    }
    if (*str != ']') { ep = "array"; return 0; }
    return str + 1;
}

static const char *parse_object(cJSON *item, const char *str) {
    cJSON *child;
    if (*str != '{') { ep = "object"; return 0; }
    item->type = cJSON_Object;
    str = skip(str + 1);
    if (*str == '}') return str + 1;
    child = cJSON_New_Item();
    if (!item->child) item->child = child;
    str = skip(parse_string(child, str));
    cJSON_AddItemToObject(item, child->valuestring, child);
    item->child->valuestring = 0;
    if (*str == ',') {
        str = skip(str + 1);
        while (1) {
            cJSON *new_item = cJSON_New_Item();
            if (!new_item) return 0;
            str = skip(parse_string(new_item, str));
            cJSON_AddItemToObject(item, new_item->valuestring, new_item);
            new_item->valuestring = 0;
            str = skip(str + 1);
            if (*str == ',') str++;
            else break;
        }
    }
    if (*str != '}') { ep = "object"; return 0; }
    return str + 1;
}

static const char *parse_value(cJSON *item, const char *value) {
    if (!value) return 0;
    if (!strncmp(value, "null", 4)) { item->type = cJSON_NULL; return value + 4; }
    if (!strncmp(value, "false", 5)) { item->type = cJSON_False; return value + 5; }
    if (!strncmp(value, "true", 4)) { item->type = cJSON_True; return value + 4; }
    if (*value == '"') return parse_string(item, value);
    if (*value == '[') return parse_array(item, value);
    if (*value == '{') return parse_object(item, value);
    return parse_number(item, value);
}

cJSON *cJSON_Parse(const char *value) {
    cJSON *c = cJSON_New_Item();
    ep = 0;
    if (!c) return 0;
    parse_value(c, skip(value));
    return c;
}

cJSON *cJSON_GetObjectItem(cJSON *object, const char *string) {
    cJSON *c = object->child;
    while (c && cJSON_strcasecmp(c->valuestring, string)) c = c->next;
    return c;
}

int cJSON_GetArraySize(cJSON *array) {
    cJSON *c = array->child;
    int i = 0;
    while (c) { i++; c = c->next; }
    return i;
}

cJSON *cJSON_GetArrayItem(cJSON *array, int item) {
    cJSON *c = array->child;
    while (c && item > 0) { item--; c = c->next; }
    return c;
}

static char *print_string_ptr(const char *str) {
    const char *ptr;
    char *out, *ptr2;
    if (!str) return cJSON_strdup("");
    ptr = str;
    while ((ptr = strpbrk(ptr, "\"\\\n\r\t\b\f"))) {
        switch (*ptr) {
            case '"': case '\\': ptr++; break;
            case '\n': case '\r': case '\t': case '\b': case '\f': ptr++; break;
            default: ptr++;
        }
    }
    out = (char *)cJSON_malloc((size_t)(ptr - str) + 2);
    if (!out) return 0;
    ptr2 = out;
    ptr = str;
    while (*ptr) {
        if (*ptr > 31 && *ptr != '"' && *ptr != '\\')
            *ptr2++ = *ptr++;
        else {
            *ptr2++ = '\\';
            switch (*ptr) {
                case '\\': *ptr2++ = '\\'; break;
                case '"': *ptr2++ = '"'; break;
                case '\n': *ptr2++ = 'n'; break;
                case '\r': *ptr2++ = 'r'; break;
                case '\t': *ptr2++ = 't'; break;
                case '\b': *ptr2++ = 'b'; break;
                case '\f': *ptr2++ = 'f'; break;
            }
            ptr++;
        }
    }
    *ptr2 = 0;
    return out;
}

static char *print_number(cJSON *item) {
    char *str = (char *)cJSON_malloc(64);
    if (str) {
        double d = item->valuedouble;
        if (d == 0) strcpy(str, "0");
        else if (fabs(d) < 1e-6 || fabs(d) > 1e9) sprintf(str, "%g", d);
        else sprintf(str, "%.0f", d);
    }
    return str;
}

static char *print_array(cJSON *item, int depth, int fmt) {
    char *entries = NULL;
    cJSON *child = item->child;
    int numentries = 0;
    char *ptr, *ret;
    while (child) { numentries++; child = child->next; }
    entries = (char *)cJSON_malloc((numentries ? numentries : 1) * 1024);
    if (!entries) return 0;
    entries[0] = '\0';
    child = item->child;
    while (child) {
        char *printed = print_value(child, depth + 1, fmt);
        if (!printed) { cJSON_free(entries); return 0; }
        strcat(entries, printed);
        cJSON_free(printed);
        if (child->next) strcat(entries, ",");
        child = child->next;
    }
    ptr = entries;
    if (*ptr == 0) {
        ret = cJSON_strdup("[]");
        cJSON_free(entries);
        return ret;
    }
    ret = (char *)cJSON_malloc(strlen(entries) + 4);
    if (!ret) { cJSON_free(entries); return 0; }
    sprintf(ret, "[%s]", entries);
    cJSON_free(entries);
    return ret;
}

static char *print_object(cJSON *item, int depth, int fmt) {
    char *entries = NULL;
    cJSON *child = item->child;
    int numentries = 0;
    char *ptr, *ret, *key;
    while (child) { numentries++; child = child->next; }
    entries = (char *)cJSON_malloc((numentries ? numentries : 1) * 1024);
    if (!entries) return 0;
    entries[0] = '\0';
    child = item->child;
    while (child) {
        key = print_string_ptr(child->valuestring);
        if (!key) { cJSON_free(entries); return 0; }
        strcat(entries, key);
        cJSON_free(key);
        strcat(entries, ":");
        char *printed = print_value(child, depth + 1, fmt);
        if (!printed) { cJSON_free(entries); return 0; }
        strcat(entries, printed);
        cJSON_free(printed);
        if (child->next) strcat(entries, ",");
        child = child->next;
    }
    ptr = entries;
    if (*ptr == 0) {
        ret = cJSON_strdup("{}");
        cJSON_free(entries);
        return ret;
    }
    ret = (char *)cJSON_malloc(strlen(entries) + 4);
    if (!ret) { cJSON_free(entries); return 0; }
    sprintf(ret, "{%s}", entries);
    cJSON_free(entries);
    return ret;
}

static char *print_value(cJSON *item, int depth, int fmt) {
    if (!item) return cJSON_strdup("null");
    switch (item->type) {
        case cJSON_Object: return print_object(item, depth, fmt);
        case cJSON_Array: return print_array(item, depth, fmt);
        case cJSON_String: return print_string_ptr(item->valuestring);
        case cJSON_Number: return print_number(item);
        case cJSON_True: return cJSON_strdup("true");
        case cJSON_False: return cJSON_strdup("false");
        case cJSON_NULL: return cJSON_strdup("null");
        default: return cJSON_strdup("null");
    }
}

char *cJSON_Print(cJSON *item) { return print_value(item, 0, 0); }