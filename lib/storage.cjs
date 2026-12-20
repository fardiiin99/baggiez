module.exports = async function storage(res) {
  if (!process.env.VERCEL) return require("./local.cjs");
  const { get, put } = await import("@vercel/blob");
  const key = process.env.ADMIN_KEY?.trim();
  if (!key) throw Error("Missing key");
  const path = "store.json";
  const snapshot = await get(path, { access: "private", useCache: false });
  const records = new Map(
    snapshot ? await new Response(snapshot.stream).json() : [],
  );
  let dirty = false;
  return {
    key,
    db: { exec() {} },
    get: (k) => records.get(k),
    list: (prefix) =>
      Array.from(records)
        .reverse()
        .filter(([k]) => k.startsWith(prefix + "/"))
        .map(([, v]) => v),
    put(k, v) {
      dirty = true;
      records.delete(k);
      if (v !== null) records.set(k, v);
    },
    async commit() {
      if (!dirty) return;
      for (const [k, v] of records)
        if (k.startsWith("session/") && v.until < Date.now()) records.delete(k);
      try {
        await put(path, JSON.stringify([...records]), {
          access: "private",
          contentType: "application/json",
          addRandomSuffix: false,
          allowOverwrite: !!snapshot,
          ...(snapshot ? { ifMatch: snapshot.blob.etag } : {}),
        });
      } catch (e) {
        console.error(e.name);
        res.removeHeader("Set-Cookie");
        throw Error("Could not save changes. Refresh and try again.");
      }
    },
  };
};
