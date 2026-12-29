import { assertEquals } from "jsr:@std/assert@1";
import { filterStories } from "./hn_digest.ts";

const items = [
  { id: 1, title: "Deno 3 released", url: "https://a.example", score: 10, by: "x" },
  { id: 2, title: "Cooking with Rust", score: 5, by: "y" },
  { id: 3, title: "Unrelated", score: 1, by: "z" },
  { id: 4, title: "RUST and Deno together", score: 7, by: "w" },
  null,
  { id: 5, type: "job" },
];

Deno.test("keeps titles matching any keyword, case-insensitive", () => {
  assertEquals(filterStories(items, ["rust"], 10).map((s) => s.id), [2, 4]);
});

Deno.test("matches any of several keywords", () => {
  assertEquals(
    filterStories(items, ["deno", "rust"], 10).map((s) => s.id),
    [1, 2, 4],
  );
});

Deno.test("respects limit", () => {
  assertEquals(filterStories(items, ["deno", "rust"], 2).length, 2);
});

Deno.test("skips null and title-less items; empty keywords match nothing", () => {
  assertEquals(filterStories(items, [], 10), []);
  assertEquals(filterStories([null, { id: 9 }], ["x"], 10), []);
});

Deno.test("falls back to HN item url when story has none", () => {
  assertEquals(filterStories(items, ["cooking"], 5)[0].url,
    "https://news.ycombinator.com/item?id=2");
});
