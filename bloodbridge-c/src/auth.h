#ifndef AUTH_H
#define AUTH_H

#include <stddef.h>

/* Hash a password with BCrypt (uses crypt() with $2a$ salt) */
/* Output buffer must be at least 60 chars */
int auth_hash_password(const char *password, char *output, size_t out_len);

/* Verify a password against a hash. Returns 1 if match, 0 if not. */
int auth_verify_password(const char *password, const char *hash);

/* Generate a random opaque token (hex string, 43 chars) */
void auth_generate_token(char *token, size_t len);

/* Compute SHA-256 hex of raw token for storage */
void auth_hash_token(const char *raw, char *hex_out, size_t hex_len);

/* Look up user by email, verify password. Returns user_id or -1. */
int auth_login(const char *email, const char *password);

/* Register a new user. Returns user_id or -1 on error. */
int auth_register(const char *email, const char *password_hash,
                  const char *full_name, const char *role,
                  int account_status);

#endif /* AUTH_H */