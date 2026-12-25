CREATE TABLE "trails" (
	"player_id" uuid NOT NULL,
	"species_id" integer NOT NULL,
	"escapes" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "trails_player_id_species_id_pk" PRIMARY KEY("player_id","species_id")
);
--> statement-breakpoint
ALTER TABLE "battles" ADD COLUMN "lesson" text;--> statement-breakpoint
ALTER TABLE "encounters" ADD COLUMN "approach" jsonb;--> statement-breakpoint
ALTER TABLE "encounters" ADD COLUMN "trail" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "encounters" ADD COLUMN "favoured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "commands" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "practised" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "trails" ADD CONSTRAINT "trails_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;