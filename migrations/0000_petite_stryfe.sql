CREATE TABLE `flashcard_decks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`deviceId` text NOT NULL,
	`name` text NOT NULL,
	`createdAt` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `flashcards` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`deckId` integer NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`createdAt` integer NOT NULL,
	FOREIGN KEY (`deckId`) REFERENCES `flashcard_decks`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `notes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`deviceId` text NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `transcriptions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`deviceId` text NOT NULL,
	`text` text NOT NULL,
	`durationSeconds` integer DEFAULT 0 NOT NULL,
	`isFinal` integer DEFAULT true NOT NULL,
	`createdAt` integer NOT NULL
);
