import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";

const realPrisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
});

const isDummyDb = 
  !process.env.DATABASE_URL || 
  process.env.DATABASE_URL.includes("localhost:5432") || 
  process.env.DATABASE_URL.includes("johndoe") ||
  process.env.MOCK_DB === "true";

let useMock = isDummyDb;
if (useMock) {
  console.warn("⚠️ [Prisma] Offline/dummy database detected. Falling back to local mock database (local-mock-db.json) for development.");
}

const mockFilePath = path.join(process.cwd(), "prisma", "local-mock-db.json");

let mockDbModel: any = null;

async function getMockDbModel() {
  if (mockDbModel) return mockDbModel;
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) return null;

  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }
    const schema = new mongoose.Schema({
      key: { type: String, required: true, unique: true },
      data: { type: mongoose.Schema.Types.Mixed, default: {} }
    }, { timestamps: true });
    mockDbModel = mongoose.models.PrismaMockDb || mongoose.model("PrismaMockDb", schema);
    return mockDbModel;
  } catch (err) {
    console.error("Failed to connect to MongoDB for mock db:", err);
    return null;
  }
}

async function loadMockDb(): Promise<Record<string, any>> {
  try {
    const Model = await getMockDbModel();
    if (Model) {
      const doc = await Model.findOne({ key: "arena_x_mock_db" });
      if (doc) return doc.data || {};
    }
  } catch (err) {
    console.error("Failed to load mock db from MongoDB:", err);
  }

  if (!fs.existsSync(mockFilePath)) {
    const dir = path.dirname(mockFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(mockFilePath, JSON.stringify({}, null, 2), "utf8");
    return {};
  }
  try {
    return JSON.parse(fs.readFileSync(mockFilePath, "utf8"));
  } catch (err) {
    return {};
  }
}

async function saveMockDb(db: any) {
  try {
    const Model = await getMockDbModel();
    if (Model) {
      await Model.findOneAndUpdate(
        { key: "arena_x_mock_db" },
        { data: db },
        { upsert: true, new: true }
      );
    }
  } catch (err) {
    console.error("Failed to save mock db to MongoDB:", err);
  }

  try {
    fs.writeFileSync(mockFilePath, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to save mock db to local file:", err);
  }
}

function matchesQuery(item: any, query: any): boolean {
  if (!query) return true;
  for (const [key, val] of Object.entries(query)) {
    if (key === "OR") {
      if (!Array.isArray(val)) continue;
      const match = val.some((subQuery: any) => matchesQuery(item, subQuery));
      if (!match) return false;
      continue;
    }
    if (key === "AND") {
      if (!Array.isArray(val)) continue;
      const match = val.every((subQuery: any) => matchesQuery(item, subQuery));
      if (!match) return false;
      continue;
    }
    // Handle nested filters like { gte: ... }
    if (val && typeof val === "object" && !Array.isArray(val)) {
      if ("gte" in val) {
        const itemVal = item[key] ? new Date(item[key]).getTime() : 0;
        const compareVal = new Date((val as any).gte).getTime();
        if (itemVal < compareVal) return false;
        continue;
      }
      if ("lte" in val) {
        const itemVal = item[key] ? new Date(item[key]).getTime() : 0;
        const compareVal = new Date((val as any).lte).getTime();
        if (itemVal > compareVal) return false;
        continue;
      }
    }
    let itemVal = item[key];
    if (itemVal === undefined || itemVal === null) {
      if (val === false) itemVal = false;
      if (val === 0) itemVal = 0;
      if (val === "") itemVal = "";
    }
    if (itemVal !== val) return false;
  }
  return true;
}

function parseDates(item: any): any {
  if (!item) return item;
  const result = { ...item };
  for (const [key, val] of Object.entries(result)) {
    if (typeof val === "string" && (key.endsWith("At") || key.endsWith("Date") || key === "birthday")) {
      if (!isNaN(Date.parse(val))) {
        result[key] = new Date(val);
      }
    }
  }
  return result;
}

function applyPrismaUpdates(data: any, currentItem: any): any {
  const result = { ...data };
  for (const [key, val] of Object.entries(result)) {
    if (val && typeof val === "object" && !Array.isArray(val)) {
      if ("increment" in val) {
        const currentVal = currentItem[key] || 0;
        result[key] = currentVal + (val as any).increment;
      } else if ("decrement" in val) {
        const currentVal = currentItem[key] || 0;
        result[key] = currentVal - (val as any).decrement;
      } else if ("set" in val) {
        result[key] = (val as any).set;
      }
    }
  }
  return result;
}

const createModelProxy = (modelName: string) => {
  return new Proxy({}, {
    get(target, propName: string) {
      return async function (...args: any[]) {
        const params = args[0] || {};
        
        if (!useMock) {
          try {
            return await (realPrisma as any)[modelName][propName](...args);
          } catch (err: any) {
            const isConnectionError = 
              err.message?.includes("Can't reach database server") ||
              err.message?.includes("Connection") ||
              err.code === "P1001" ||
              err.code === "P1002" ||
              err.code === "P1003" ||
              err.code === "P1008" ||
              err.code === "P1017";
            
            if (isConnectionError) {
              console.warn(`⚠️ Database connection failed. Falling back to local mock database (local-mock-db.json) for offline development.`);
              useMock = true;
            } else {
              throw err;
            }
          }
        }
        
        const db = await loadMockDb();
        const pluralKey = `${modelName}s`;
        if (!db[pluralKey]) db[pluralKey] = [];
        const collection = db[pluralKey];
        
        console.log(`[MOCK DB] ${modelName}.${propName} called with:`, JSON.stringify(params));
        
        if (propName === "findFirst" || propName === "findUnique") {
          let items = [...collection];
          if (params.orderBy) {
            const [orderKey, orderDirection] = Object.entries(params.orderBy)[0] as [string, any];
            items.sort((a: any, b: any) => {
              const valA = a[orderKey];
              const valB = b[orderKey];
              if (valA < valB) return orderDirection === "asc" ? -1 : 1;
              if (valA > valB) return orderDirection === "asc" ? 1 : -1;
              return 0;
            });
          }
          const item = items.find((x: any) => matchesQuery(x, params.where));
          console.log(`[MOCK DB] findFirst/Unique returned:`, JSON.stringify(item));
          return item ? parseDates(item) : null;
        }
        
        if (propName === "findMany") {
          let items = collection.filter((x: any) => matchesQuery(x, params.where));
          if (params.orderBy) {
            const [orderKey, orderDirection] = Object.entries(params.orderBy)[0] as [string, any];
            items.sort((a: any, b: any) => {
              if (a[orderKey] < b[orderKey]) return orderDirection === "asc" ? -1 : 1;
              if (a[orderKey] > b[orderKey]) return orderDirection === "asc" ? 1 : -1;
              return 0;
            });
          }
          return items.map(parseDates);
        }
        
        if (propName === "count") {
          const items = collection.filter((x: any) => matchesQuery(x, params.where));
          return items.length;
        }
        
        if (propName === "create") {
          const data = params.data || {};
          const newItem = {
            id: data.id || Math.random().toString(36).substr(2, 9),
            ...data,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          collection.push(newItem);
          await saveMockDb(db);
          return parseDates(newItem);
        }
        
        if (propName === "update") {
          const itemIndex = collection.findIndex((x: any) => matchesQuery(x, params.where));
          if (itemIndex === -1) {
            throw new Error(`Record not found for update in model ${modelName}`);
          }
          const item = collection[itemIndex];
          const updatedItem = {
            ...item,
            ...applyPrismaUpdates(params.data || {}, item),
            updatedAt: new Date().toISOString(),
          };
          collection[itemIndex] = updatedItem;
          await saveMockDb(db);
          return parseDates(updatedItem);
        }

        
        if (propName === "delete") {
          const itemIndex = collection.findIndex((x: any) => matchesQuery(x, params.where));
          if (itemIndex === -1) {
            throw new Error(`Record not found for delete in model ${modelName}`);
          }
          const deleted = collection.splice(itemIndex, 1)[0];
          await saveMockDb(db);
          return parseDates(deleted);
        }
        
        if (propName === "deleteMany") {
          const initialLen = collection.length;
          db[pluralKey] = collection.filter((x: any) => !matchesQuery(x, params.where));
          const deletedCount = initialLen - db[pluralKey].length;
          await saveMockDb(db);
          return { count: deletedCount };
        }
        
        throw new Error(`Prisma mock method ${propName} not implemented on model ${modelName}`);
      };
    }
  });
};

const prismaProxy = new Proxy(realPrisma, {
  get(target, propName: string) {
    if (propName === "$transaction") {
      return async function (arg: any) {
        if (!useMock) {
          try {
            return await realPrisma.$transaction(arg);
          } catch (err: any) {
            const isConnectionError = 
              err.message?.includes("Can't reach database server") ||
              err.message?.includes("Connection") ||
              err.code === "P1001";
            if (isConnectionError) {
              console.warn(`⚠️ Database connection failed during transaction. Falling back to local mock database.`);
              useMock = true;
            } else {
              throw err;
            }
          }
        }
        if (typeof arg === "function") {
          return await arg(prismaProxy);
        } else if (Array.isArray(arg)) {
          const results = [];
          for (const promise of arg) {
            results.push(await promise);
          }
          return results;
        }
      };
    }
    
    if (typeof propName === "string" && propName[0] === propName[0].toLowerCase() && propName !== "$on" && propName !== "$use" && propName !== "$connect" && propName !== "$disconnect") {
      return createModelProxy(propName);
    }
    
    return (realPrisma as any)[propName];
  }
});

export const prisma = prismaProxy;

if (process.env.NODE_ENV !== "production") {
  (globalThis as any).prisma = prismaProxy;
}


