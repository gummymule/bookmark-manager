// Local server. On Vercel, app.ts is the entry file and this one isn't used.
import app from "./app.ts";

const port = Number(process.env.PORT ?? 4000);

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Bookmark API listening on http://localhost:${port}`);
});
