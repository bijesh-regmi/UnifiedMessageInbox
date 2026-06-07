import fs from "node:fs";
import path from "node:path";
import { createInboxStore } from "./store.js";

export function createStoreFromConfig(config) {
  if (!config.storage?.dataFile) {
    return createInboxStore();
  }

  return createFileBackedInboxStore(config.storage.dataFile);
}

export function createFileBackedInboxStore(dataFile) {
  const resolvedPath = path.resolve(dataFile);
  const initialState = readState(resolvedPath);

  return createInboxStore({
    initialState,
    onChange: (snapshot) => writeState(resolvedPath, snapshot)
  });
}

function readState(filePath) {
  if (!fs.existsSync(filePath)) {
    return { version: 1, messages: [], conversations: [] };
  }

  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  return {
    version: 1,
    messages: Array.isArray(data.messages) ? data.messages : [],
    conversations: Array.isArray(data.conversations) ? data.conversations : []
  };
}

function writeState(filePath, snapshot) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, `${JSON.stringify(snapshot, null, 2)}\n`);
  fs.renameSync(tempPath, filePath);
}
