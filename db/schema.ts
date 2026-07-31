import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const experts = sqliteTable("experts", {
  id: text("id").primaryKey(),
  owner: text("owner").notNull(),
  name: text("name").notNull(),
  hospital: text("hospital").notNull(),
  department: text("department").notNull(),
  title: text("title").notNull(),
  tag: text("tag").notNull(),
  focus: text("focus").notNull(),
  visits: integer("visits").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

export const records = sqliteTable("records", {
  id: text("id").primaryKey(),
  owner: text("owner").notNull(),
  kind: text("kind").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  expert: text("expert").notNull(),
  hospital: text("hospital").notNull(),
  department: text("department").notNull(),
  title: text("title").notNull(),
  goal: text("goal").notNull(),
  content: text("content").notNull(),
  insight: text("insight").notNull(),
  insightTag: text("insight_tag").notNull(),
  visitNo: integer("visit_no").notNull().default(1),
  duration: text("duration").notNull(),
  audioKey: text("audio_key"),
  transcriptStatus: text("transcript_status").notNull().default("not_required"),
  createdAt: text("created_at").notNull(),
});

export const recordDetails = sqliteTable(
  "record_details",
  {
    id: text("id").notNull(),
    owner: text("owner").notNull(),
    detailsJson: text("details_json").notNull().default("{}"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.id, table.owner] })],
);

export const recordDeletions = sqliteTable(
  "record_deletions",
  {
    id: text("id").notNull(),
    owner: text("owner").notNull(),
    deletedAt: text("deleted_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.id, table.owner] })],
);
