CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"window" timestamp with time zone NOT NULL,
	"count" integer NOT NULL
);
