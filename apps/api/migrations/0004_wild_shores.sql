CREATE TABLE "families" (
	"player_id" uuid NOT NULL,
	"family" integer NOT NULL,
	"echoes" integer DEFAULT 0 NOT NULL,
	"earned" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "families_player_id_family_pk" PRIMARY KEY("player_id","family"),
	CONSTRAINT "families_echoes_not_negative" CHECK ("families"."echoes" >= 0)
);
--> statement-breakpoint
CREATE TABLE "lineups" (
	"player_id" uuid NOT NULL,
	"slot" integer NOT NULL,
	"name" text NOT NULL,
	"creature_ids" uuid[] NOT NULL,
	CONSTRAINT "lineups_player_id_slot_pk" PRIMARY KEY("player_id","slot"),
	CONSTRAINT "lineups_slot_range" CHECK ("lineups"."slot" between 1 and 6)
);
--> statement-breakpoint
CREATE TABLE "shifts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"creature_id" uuid NOT NULL,
	"program" text NOT NULL,
	"hours" integer NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'active' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "battles" ADD COLUMN "trial" jsonb;--> statement-breakpoint
ALTER TABLE "creatures" ADD COLUMN "origin" text;--> statement-breakpoint
ALTER TABLE "creatures" ADD COLUMN "trials" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "encounters" ADD COLUMN "place" text DEFAULT 'glade' NOT NULL;--> statement-breakpoint
ALTER TABLE "encounters" ADD COLUMN "grown_level" integer;--> statement-breakpoint
ALTER TABLE "encounters" ADD COLUMN "shadows" integer[];--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "place" text DEFAULT 'glade' NOT NULL;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "lens" text;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "mill_level" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "families" ADD CONSTRAINT "families_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lineups" ADD CONSTRAINT "lineups_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_creature_id_creatures_id_fk" FOREIGN KEY ("creature_id") REFERENCES "public"."creatures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "shifts_player_idx" ON "shifts" USING btree ("player_id");--> statement-breakpoint
CREATE UNIQUE INDEX "shifts_one_active" ON "shifts" USING btree ("creature_id") WHERE "shifts"."status" = 'active';--> statement-breakpoint
INSERT INTO "families" ("player_id", "family", "echoes", "earned")
SELECT "creatures"."player_id", "lines"."family", sum(2 * (least("creatures"."star", 3) - 1)), sum(2 * (least("creatures"."star", 3) - 1))
FROM "creatures" JOIN (VALUES
	(2101, 2101), (2102, 2101), (2103, 2101), (2104, 2104), (2105, 2104), (2106, 2106), (2107, 2101), (2111, 2111), (2112, 2112), (2113, 2112),
	(2115, 2115), (2121, 2121), (2123, 2123), (2124, 2123), (2201, 2201), (2202, 2201), (2203, 2201), (2204, 2204), (2205, 2204), (2206, 2206),
	(2207, 2201), (2211, 2211), (2212, 2211), (2215, 2215), (2221, 2221), (2222, 2221), (2301, 2301), (2302, 2301), (2303, 2301), (2304, 2304),
	(2305, 2304), (2306, 2306), (2307, 2301), (2311, 2311), (2312, 2311), (2314, 2314), (2316, 2316), (2321, 2321), (2401, 2401), (2402, 2401),
	(2403, 2401), (2404, 2404), (2405, 2404), (2406, 2406), (2407, 2401), (2411, 2411), (2412, 2411), (2413, 2411), (2414, 2414), (2415, 2414),
	(2421, 2421), (2501, 2501), (2502, 2501), (2503, 2501), (2504, 2504), (2505, 2504), (2506, 2506), (2507, 2501), (2511, 2511), (2601, 2601),
	(2602, 2601), (2603, 2601), (2604, 2604), (2605, 2604), (2606, 2606), (2607, 2601), (2611, 2611), (2612, 2611), (2615, 2615), (2621, 2621),
	(2622, 2621), (2631, 2631), (2632, 2631), (2701, 2701), (2702, 2701), (2703, 2701), (2704, 2704), (2705, 2704), (2706, 2706), (2707, 2701),
	(2711, 2711), (2712, 2711), (2721, 2721), (2722, 2721), (2725, 2725), (2726, 2725), (2801, 2801), (2802, 2801), (2803, 2801), (2804, 2804),
	(2805, 2804), (2806, 2806), (2807, 2801), (2811, 2811), (2812, 2811), (2821, 2821), (2822, 2821), (2901, 2901), (2902, 2901), (2903, 2901),
	(2904, 2904), (2905, 2904), (2906, 2906), (2907, 2901), (2921, 2921), (3001, 3001), (3002, 3001), (3003, 3001), (3004, 3004), (3005, 3004),
	(3006, 3006), (3007, 3001), (3011, 3011), (3021, 3021), (3022, 3021), (3025, 3025)
) AS "lines" ("species", "family") ON "lines"."species" = "creatures"."species_id"
WHERE "creatures"."exiled_at" IS NULL AND "creatures"."star" > 1
GROUP BY "creatures"."player_id", "lines"."family";
