CC = gcc
CFLAGS = -std=c11 -Wall -Wextra -O2 -pthread -Iinclude -Isrc
LDFLAGS = -lmysqlclient -lcrypto -lpthread -lm

SRCDIR = src
OBJDIR = obj
TARGET = bloodbridge

SRCS = $(SRCDIR)/main.c \
       $(SRCDIR)/server.c \
       $(SRCDIR)/db.c \
       $(SRCDIR)/auth.c \
       $(SRCDIR)/json.c \
       $(SRCDIR)/handlers/auth.c \
       $(SRCDIR)/handlers/blood_bank.c \
       $(SRCDIR)/handlers/inventory.c \
       $(SRCDIR)/handlers/blood_request.c \
       $(SRCDIR)/handlers/hospital.c \
       $(SRCDIR)/handlers/patient.c

OBJS = $(SRCS:$(SRCDIR)/%.c=$(OBJDIR)/%.o)

all: $(TARGET)

$(TARGET): $(OBJS)
	$(CC) $(CFLAGS) -o $@ $^ $(LDFLAGS)

$(OBJDIR)/%.o: $(SRCDIR)/%.c | $(OBJDIR)
	$(CC) $(CFLAGS) -c -o $@ $<

$(OBJDIR):
	mkdir -p $(OBJDIR)/handlers

clean:
	rm -rf $(OBJDIR) $(TARGET)

.PHONY: all clean