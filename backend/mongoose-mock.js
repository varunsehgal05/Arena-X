const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'mock-db.json');

function newObjectId() {
  const chars = 'abcdef0123456789';
  return Array.from({ length: 24 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

class ObjectId {
  constructor(id) {
    if (id instanceof ObjectId) {
      this.str = id.str;
    } else if (id) {
      this.str = id.toString();
    } else {
      this.str = newObjectId();
    }
  }
  toString() { return this.str; }
  toJSON() { return this.str; }
  equals(other) {
    return this.toString() === (other ? other.toString() : '');
  }
}
ObjectId.isValid = function(id) {
  if (!id) return false;
  return /^[0-9a-fA-F]{24}$/.test(id.toString());
};

let inMemoryDb = null;

function loadDb() {
  if (process.env.NODE_ENV === 'test' && inMemoryDb) {
    return inMemoryDb;
  }
  if (!fs.existsSync(dbPath)) {
    const defaultDb = {
      users: [],
      clans: [],
      tournaments: [],
      scrims: [],
      reports: [],
      leaderboards: [],
      messages: [],
      wallettransactions: [],
      notifications: [],
      communities: [],
      communityposts: [],
      paymentrequests: []
    };
    fs.writeFileSync(dbPath, JSON.stringify(defaultDb, null, 2), 'utf8');
    if (process.env.NODE_ENV === 'test') {
      inMemoryDb = defaultDb;
    }
    return defaultDb;
  }
  try {
    const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    if (process.env.NODE_ENV === 'test') {
      inMemoryDb = db;
    }
    return db;
  } catch (e) {
    console.error("Failed to read mock-db.json, recreating standard db", e);
    return {};
  }
}

function saveDb(db) {
  if (process.env.NODE_ENV === 'test') {
    inMemoryDb = db;
    // Asynchronous write in background to not block test execution loop
    fs.writeFile(dbPath, JSON.stringify(db, null, 2), 'utf8', () => {});
    return;
  }
  try {
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  } catch (e) {
    console.error("Failed to save mock-db.json", e);
  }
}

function isFieldDefinition(obj) {
  return obj && typeof obj === 'object' && ('type' in obj || 'default' in obj || 'enum' in obj || 'required' in obj);
}

function isNestedSchema(definition) {
  if (!definition || typeof definition !== 'object' || Array.isArray(definition)) return false;
  if (isFieldDefinition(definition)) return false;
  return Object.values(definition).some(isFieldDefinition);
}

function applySchemaDefaults(data, schemaDef) {
  const result = data ? { ...data } : {};
  if (!schemaDef) return result;

  for (const [key, fieldDef] of Object.entries(schemaDef)) {
    if (Array.isArray(fieldDef)) {
      if (result[key] === undefined || result[key] === null) {
        result[key] = [];
      }
      continue;
    }

    if (isNestedSchema(fieldDef)) {
      result[key] = applySchemaDefaults(result[key], fieldDef);
      continue;
    }

    if (result[key] === undefined || result[key] === null) {
      if (fieldDef && typeof fieldDef === 'object' && 'default' in fieldDef) {
        result[key] = typeof fieldDef.default === 'function' ? fieldDef.default() : fieldDef.default;
      }
    }
  }
  return result;
}

function applySchemaModifiers(data, schemaDef) {
  if (!data || !schemaDef) return data;
  const result = { ...data };

  for (const [key, fieldDef] of Object.entries(schemaDef)) {
    if (result[key] === undefined || result[key] === null) continue;

    if (isNestedSchema(fieldDef)) {
      result[key] = applySchemaModifiers(result[key], fieldDef);
      continue;
    }

    if (fieldDef && typeof fieldDef === 'object' && !Array.isArray(fieldDef)) {
      if (fieldDef.trim && typeof result[key] === 'string') {
        result[key] = result[key].trim();
      }
      if (fieldDef.lowercase && typeof result[key] === 'string') {
        result[key] = result[key].toLowerCase();
      }
    }
  }
  return result;
}


function matchQuery(doc, query) {
  if (!query) return true;
  for (const [key, val] of Object.entries(query)) {
    if (key === '$or') {
      if (!Array.isArray(val)) continue;
      let matched = false;
      for (const q of val) {
        if (matchQuery(doc, q)) {
          matched = true;
          break;
        }
      }
      if (!matched) return false;
      continue;
    }
    if (key === '$and') {
      if (!Array.isArray(val)) continue;
      let matched = true;
      for (const q of val) {
        if (!matchQuery(doc, q)) {
          matched = false;
          break;
        }
      }
      if (!matched) return false;
      continue;
    }

    const docVal = doc[key];
    if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date) && !(val instanceof ObjectId)) {
      for (const [op, opVal] of Object.entries(val)) {
        if (op === '$in') {
          const list = Array.isArray(opVal) ? opVal : [opVal];
          const stringifiedList = list.map(v => v ? v.toString() : '');
          if (Array.isArray(docVal)) {
            if (!docVal.some(dv => stringifiedList.includes(dv ? dv.toString() : ''))) return false;
          } else {
            const docValStr = docVal ? docVal.toString() : '';
            if (!stringifiedList.includes(docValStr)) return false;
          }
        } else if (op === '$nin') {
          const list = Array.isArray(opVal) ? opVal : [opVal];
          const stringifiedList = list.map(v => v ? v.toString() : '');
          const docValStr = docVal ? docVal.toString() : '';
          if (stringifiedList.includes(docValStr)) return false;
        } else if (op === '$gte') {
          const parseVal = (v) => {
            if (v instanceof Date) return v.getTime();
            if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) {
              const d = Date.parse(v);
              if (!isNaN(d)) return d;
            }
            return v;
          };
          if (!(parseVal(docVal) >= parseVal(opVal))) return false;
        } else if (op === '$lte') {
          const parseVal = (v) => {
            if (v instanceof Date) return v.getTime();
            if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) {
              const d = Date.parse(v);
              if (!isNaN(d)) return d;
            }
            return v;
          };
          if (!(parseVal(docVal) <= parseVal(opVal))) return false;
        } else if (op === '$gt') {
          const parseVal = (v) => {
            if (v instanceof Date) return v.getTime();
            if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) {
              const d = Date.parse(v);
              if (!isNaN(d)) return d;
            }
            return v;
          };
          if (!(parseVal(docVal) > parseVal(opVal))) return false;
        } else if (op === '$lt') {
          const parseVal = (v) => {
            if (v instanceof Date) return v.getTime();
            if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) {
              const d = Date.parse(v);
              if (!isNaN(d)) return d;
            }
            return v;
          };
          if (!(parseVal(docVal) < parseVal(opVal))) return false;
        } else if (op === '$ne') {
          const docValStr = docVal ? docVal.toString() : '';
          const opValStr = opVal ? opVal.toString() : '';
          if (docValStr === opValStr) return false;
        } else if (op === '$exists') {
          const exists = docVal !== undefined;
          if (exists !== !!opVal) return false;
        }
      }
    } else {
      const expected = val ? val.toString() : '';
      const actual = docVal ? docVal.toString() : '';
      if (Array.isArray(docVal)) {
        const stringifiedArr = docVal.map(v => v ? v.toString() : '');
        if (!stringifiedArr.includes(expected)) return false;
      } else {
        if (actual !== expected) return false;
      }
    }
  }
  return true;
}

function sortResults(results, sortField) {
  if (!sortField) return results;
  let field = sortField;
  let asc = true;
  if (typeof sortField === 'string') {
    const fields = sortField.split(' ').filter(Boolean);
    if (fields.length > 0) {
      const first = fields[0];
      if (first.startsWith('-')) {
        asc = false;
        field = first.slice(1);
      } else if (first.startsWith('+')) {
        field = first.slice(1);
      } else {
        field = first;
      }
    }
  } else if (typeof sortField === 'object') {
    const keys = Object.keys(sortField);
    if (keys.length > 0) {
      field = keys[0];
      asc = sortField[field] !== -1 && sortField[field] !== 'desc';
    }
  }
  return [...results].sort((a, b) => {
    const valA = a[field];
    const valB = b[field];
    if (valA === undefined || valA === null) return 1;
    if (valB === undefined || valB === null) return -1;
    if (valA < valB) return asc ? -1 : 1;
    if (valA > valB) return asc ? 1 : -1;
    return 0;
  });
}

function populateResults(results, populateArg) {
  if (!populateArg) return results;
  const fields = typeof populateArg === 'string'
    ? populateArg.split(' ')
    : (Array.isArray(populateArg) ? populateArg : [populateArg]);

  return results.map(doc => {
    const newDoc = { ...doc };
    for (const f of fields) {
      let fieldPath = typeof f === 'string' ? f : f.path;
      let selectFields = typeof f === 'object' ? f.select : null;
      if (!fieldPath) continue;

      const val = doc[fieldPath];
      if (val === undefined || val === null) continue;

      let targetCollection = null;
      if (fieldPath === 'clan' || fieldPath === 'teamA' || fieldPath === 'teamB') {
        targetCollection = 'clans';
      } else if (fieldPath === 'user' || fieldPath === 'sender' || fieldPath === 'recipient' || fieldPath === 'leader' || fieldPath === 'members' || fieldPath === 'reporter' || fieldPath === 'reported' || fieldPath === 'host' || fieldPath === 'creator' || fieldPath === 'author') {
        targetCollection = 'users';
      } else if (fieldPath === 'community') {
        targetCollection = 'communities';
      }

      if (!targetCollection) continue;

      const db = loadDb();
      const targetList = db[targetCollection] || [];

      if (Array.isArray(val)) {
        newDoc[fieldPath] = val.map(id => {
          const found = targetList.find(item => item._id.toString() === id.toString());
          if (found) {
            return selectFields ? filterFields(found, selectFields) : found;
          }
          return id;
        });
      } else {
        const found = targetList.find(item => item._id.toString() === val.toString());
        if (found) {
          newDoc[fieldPath] = selectFields ? filterFields(found, selectFields) : found;
        }
      }
    }
    return newDoc;
  });
}

function filterFields(obj, selectStr) {
  if (!selectStr) return obj;
  const fields = selectStr.split(' ').filter(Boolean);
  const result = {};
  for (const f of fields) {
    if (f.startsWith('-')) {
      // Exclusions
    } else {
      const fieldName = f.startsWith('+') ? f.slice(1) : f;
      result[fieldName] = obj[fieldName];
    }
  }
  result._id = obj._id;
  return result;
}

function selectFields(results, selectArg, modelName) {
  if (!selectArg) {
    if (modelName.toLowerCase() === 'user') {
      return results.map(doc => {
        const copy = { ...doc };
        delete copy.password;
        return copy;
      });
    }
    return results;
  }

  const fields = typeof selectArg === 'string' ? selectArg.split(' ').filter(Boolean) : [];
  const inclusions = fields.filter(f => !f.startsWith('-') && !f.startsWith('+'));
  const exclusions = fields.filter(f => f.startsWith('-')).map(f => f.slice(1));
  const forceInclusions = fields.filter(f => f.startsWith('+')).map(f => f.slice(1));

  return results.map(doc => {
    const copy = { ...doc };

    if (modelName.toLowerCase() === 'user' && !forceInclusions.includes('password') && !inclusions.includes('password')) {
      delete copy.password;
    }

    if (inclusions.length > 0) {
      const filtered = { _id: copy._id };
      for (const inc of inclusions) {
        filtered[inc] = copy[inc];
      }
      for (const forced of forceInclusions) {
        filtered[forced] = copy[forced];
      }
      return filtered;
    }

    for (const exc of exclusions) {
      delete copy[exc];
    }
    return copy;
  });
}

class QueryChain {
  constructor(model, executorFn) {
    this.model = model;
    this.executorFn = executorFn;
    this._selectVal = null;
    this._populateVals = [];
    this._sortVal = null;
    this._limitVal = null;
    this._skipVal = null;
  }

  select(val) {
    this._selectVal = val;
    return this;
  }

  populate(val) {
    this._populateVals.push(val);
    return this;
  }

  sort(val) {
    this._sortVal = val;
    return this;
  }

  limit(val) {
    this._limitVal = val;
    return this;
  }

  skip(val) {
    this._skipVal = val;
    return this;
  }

  session(val) {
    this._session = val;
    return this;
  }

  async exec() {
    let results = await this.executorFn();

    const isArray = Array.isArray(results);
    let list = isArray ? results : (results ? [results] : []);

    if (this._sortVal) {
      list = sortResults(list, this._sortVal);
    }

    if (this._skipVal !== null && this._skipVal !== undefined) {
      list = list.slice(this._skipVal);
    }
    if (this._limitVal !== null && this._limitVal !== undefined) {
      list = list.slice(0, this._limitVal);
    }

    for (const pop of this._populateVals) {
      list = populateResults(list, pop);
    }

    list = selectFields(list, this._selectVal, this.model.modelName);

    const instances = list.map(r => new this.model(r));
    return isArray ? instances : (instances[0] || null);
  }

  then(onResolve, onReject) {
    return this.exec().then(onResolve, onReject);
  }

  catch(onReject) {
    return this.exec().catch(onReject);
  }
}

class Document {
  constructor(data, model) {
    this._modelName = model.modelName;
    this._collectionName = model.collectionName;

    const withDefaults = model.schema && model.schema.definition
      ? applySchemaDefaults(data, model.schema.definition)
      : data;
    const withModifiers = model.schema && model.schema.definition
      ? applySchemaModifiers(withDefaults, model.schema.definition)
      : withDefaults;
    Object.assign(this, withModifiers);

    if (model.schema && model.schema.methods) {
      for (const [name, fn] of Object.entries(model.schema.methods)) {
        this[name] = fn.bind(this);
      }
    }

    if (model.schema && model.schema.virtuals) {
      for (const [name, virtual] of Object.entries(model.schema.virtuals)) {
        if (virtual.getFn) {
          Object.defineProperty(this, name, {
            get: virtual.getFn.bind(this),
            configurable: true,
            enumerable: true
          });
        }
      }
    }

    Object.defineProperty(this, 'id', {
      get() {
        return this._id ? this._id.toString() : undefined;
      },
      configurable: true,
      enumerable: true
    });

    for (const [key, val] of Object.entries(this)) {
      if (Array.isArray(val)) {
        const arr = val;
        if (!arr.pull) {
          arr.pull = function(element) {
            const idx = this.findIndex(x => x.toString() === (element ? element.toString() : ''));
            if (idx !== -1) {
              this.splice(idx, 1);
            }
            return this;
          };
        }
        if (!arr.addToSet) {
          arr.addToSet = function(element) {
            const elStr = element ? element.toString() : '';
            if (!this.some(x => (x ? x.toString() : '') === elStr)) {
              this.push(element);
            }
            return this;
          };
        }
      }
    }
  }

  async save() {
    if (this._modelName === 'User') {
      if (this.password && !this.password.startsWith('$2a$') && !this.password.startsWith('$2b$')) {
        const salt = await bcrypt.genSaltSync(10);
        this.password = await bcrypt.hashSync(this.password, salt);
      }
      if (!this.tag) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        this.tag = '#' + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
      }
    }

    this.updatedAt = new Date().toISOString();

    const db = loadDb();
    const collectionName = this._collectionName;
    if (!db[collectionName]) db[collectionName] = [];

    const pureData = {};
    for (const [k, v] of Object.entries(this)) {
      if (k.startsWith('_') && k !== '_id' && k !== '__v') continue;
      if (typeof v !== 'function' && v !== undefined) {
        pureData[k] = v;
      }
    }

    const idx = db[collectionName].findIndex(x => x._id.toString() === this._id.toString());
    if (idx !== -1) {
      db[collectionName][idx] = { ...db[collectionName][idx], ...pureData };
    } else {
      db[collectionName].push(pureData);
    }
    saveDb(db);
    return this;
  }

  async remove() {
    const db = loadDb();
    const collectionName = this._collectionName;
    if (db[collectionName]) {
      db[collectionName] = db[collectionName].filter(x => x._id.toString() !== this._id.toString());
      saveDb(db);
    }
    return this;
  }

  toJSON() {
    const obj = {};
    for (const [k, v] of Object.entries(this)) {
      if (k.startsWith('_') && k !== '_id') continue;
      if (typeof v !== 'function') {
        obj[k] = v;
      }
    }
    obj.id = this.id;
    return obj;
  }

  toObject() {
    return this.toJSON();
  }
}

function applyUpdate(doc, update) {
  if (!update) return doc;
  for (const [key, val] of Object.entries(update)) {
    if (key === '$set') {
      for (const [k, v] of Object.entries(val)) {
        doc[k] = v;
      }
    } else if (key === '$unset') {
      for (const k of Object.keys(val)) {
        delete doc[k];
      }
    } else if (key === '$push') {
      for (const [k, v] of Object.entries(val)) {
        if (!Array.isArray(doc[k])) doc[k] = [];
        if (v && typeof v === 'object' && v.$each) {
          doc[k].push(...v.$each);
        } else {
          doc[k].push(v);
        }
      }
    } else if (key === '$pull') {
      for (const [k, v] of Object.entries(val)) {
        if (Array.isArray(doc[k])) {
          doc[k] = doc[k].filter(item => {
            const itemStr = item ? item.toString() : '';
            const vStr = v ? v.toString() : '';
            return itemStr !== vStr;
          });
        }
      }
    } else if (key === '$addToSet') {
      for (const [k, v] of Object.entries(val)) {
        if (!Array.isArray(doc[k])) doc[k] = [];
        const itemsToAdd = (v && typeof v === 'object' && v.$each) ? v.$each : [v];
        for (const item of itemsToAdd) {
          const itemStr = item ? item.toString() : '';
          if (!doc[k].some(x => (x ? x.toString() : '') === itemStr)) {
            doc[k].push(item);
          }
        }
      }
    } else if (key === '$inc') {
      for (const [k, v] of Object.entries(val)) {
        doc[k] = (doc[k] || 0) + v;
      }
    } else if (key.startsWith('$')) {
      // Ignore other operators
    } else {
      doc[key] = val;
    }
  }
  return doc;
}

const compiledModels = {};

function createModelClass(modelName, schema) {
  const collectionName = modelName.toLowerCase() + 's';

  class Model extends Document {
    static get modelName() { return modelName; }
    static get collectionName() { return collectionName; }
    static get schema() { return schema; }

    constructor(data) {
      if (!data._id) {
        data._id = newObjectId();
      }
      if (!data.createdAt) {
        data.createdAt = new Date().toISOString();
      }
      super(data, Model);
    }

    static find(query) {
      return new QueryChain(Model, async () => {
        const db = loadDb();
        const list = db[collectionName] || [];
        return list.filter(doc => matchQuery(doc, query));
      });
    }

    static findOne(query) {
      return new QueryChain(Model, async () => {
        const db = loadDb();
        const list = db[collectionName] || [];
        const found = list.find(doc => matchQuery(doc, query));
        return found ? found : null;
      });
    }

    static findById(id) {
      return new QueryChain(Model, async () => {
        if (!id) return null;
        const db = loadDb();
        const list = db[collectionName] || [];
        const found = list.find(doc => doc._id.toString() === id.toString());
        return found ? found : null;
      });
    }

    static async findByIdAndUpdate(id, update, options = {}) {
      if (!id) return null;
      const db = loadDb();
      const list = db[collectionName] || [];
      const idx = list.findIndex(doc => doc._id.toString() === id.toString());
      if (idx === -1) return null;

      const oldDoc = { ...list[idx] };
      const updatedDoc = applyUpdate({ ...list[idx] }, update);
      updatedDoc.updatedAt = new Date().toISOString();
      list[idx] = updatedDoc;
      saveDb(db);

      const returnedDoc = options.new ? updatedDoc : oldDoc;
      return new Model(returnedDoc);
    }

    static async findByIdAndDelete(id) {
      if (!id) return null;
      const db = loadDb();
      const list = db[collectionName] || [];
      const idx = list.findIndex(doc => doc._id.toString() === id.toString());
      if (idx === -1) return null;

      const deleted = list[idx];
      list.splice(idx, 1);
      saveDb(db);
      return new Model(deleted);
    }

    static async findOneAndUpdate(query, update, options = {}) {
      const db = loadDb();
      const list = db[collectionName] || [];
      const idx = list.findIndex(doc => matchQuery(doc, query));
      if (idx === -1) return null;

      const oldDoc = { ...list[idx] };
      const updatedDoc = applyUpdate({ ...list[idx] }, update);
      updatedDoc.updatedAt = new Date().toISOString();
      list[idx] = updatedDoc;
      saveDb(db);

      const returnedDoc = options.new ? updatedDoc : oldDoc;
      return new Model(returnedDoc);
    }

    static async updateOne(query, update, options = {}) {
      const db = loadDb();
      const list = db[collectionName] || [];
      const idx = list.findIndex(doc => matchQuery(doc, query));
      if (idx === -1) return { matchedCount: 0, modifiedCount: 0 };

      list[idx] = applyUpdate({ ...list[idx] }, update);
      list[idx].updatedAt = new Date().toISOString();
      saveDb(db);
      return { matchedCount: 1, modifiedCount: 1 };
    }

    static async updateMany(query, update, options = {}) {
      const db = loadDb();
      const list = db[collectionName] || [];
      let count = 0;
      for (let i = 0; i < list.length; i++) {
        if (matchQuery(list[i], query)) {
          list[i] = applyUpdate({ ...list[i] }, update);
          list[i].updatedAt = new Date().toISOString();
          count++;
        }
      }
      if (count > 0) saveDb(db);
      return { matchedCount: count, modifiedCount: count };
    }

    static async deleteOne(query) {
      const db = loadDb();
      const list = db[collectionName] || [];
      const idx = list.findIndex(doc => matchQuery(doc, query));
      if (idx === -1) return { deletedCount: 0 };

      list.splice(idx, 1);
      saveDb(db);
      return { deletedCount: 1 };
    }

    static async deleteMany(query) {
      const db = loadDb();
      const list = db[collectionName] || [];
      const beforeLength = list.length;
      const filtered = list.filter(doc => !matchQuery(doc, query));
      db[collectionName] = filtered;
      saveDb(db);
      return { deletedCount: beforeLength - filtered.length };
    }

    static async create(data) {
      const isArray = Array.isArray(data);
      const items = isArray ? data : [data];
      const created = [];
      for (const item of items) {
        const doc = new Model(item);
        await doc.save();
        created.push(doc);
      }
      return isArray ? created : created[0];
    }

    static async insertMany(data) {
      return this.create(data);
    }

    static async countDocuments(query) {
      const db = loadDb();
      const list = db[collectionName] || [];
      return list.filter(doc => matchQuery(doc, query)).length;
    }
  }

  return Model;
}

class Virtual {
  constructor(name) {
    this.name = name;
    this.getFn = null;
    this.setFn = null;
  }
  get(fn) {
    this.getFn = fn;
    return this;
  }
  set(fn) {
    this.setFn = fn;
    return this;
  }
}

class Schema {
  constructor(definition, options) {
    this.definition = definition;
    this.options = options;
    this.methods = {};
    this.statics = {};
    this.virtuals = {};
  }
  virtual(name) {
    const v = new Virtual(name);
    this.virtuals[name] = v;
    return v;
  }
  pre(hook, fn) {
    // Hooks are handled inside save() logic specifically
  }
  post(hook, fn) {
  }
  set(option, value) {
  }
  index(fields, options) {
  }
}

Schema.Types = {
  ObjectId: ObjectId,
  String: String,
  Number: Number,
  Boolean: Boolean,
  Date: Date,
  Mixed: Object,
};

const mongooseMock = {
  connect: async () => {
    console.log("====================================================");
    console.log("====================================================");
    return true;
  },
  startSession: async () => ({
    startTransaction: () => {},
    commitTransaction: async () => {},
    abortTransaction: async () => {},
    endSession: () => {}
  }),
  connection: {
    on: (event, callback) => {
      if (event === 'error') {
        // No error, mock connected
      } else if (event === 'connected') {
        callback();
      }
    },
    once: (event, callback) => {
      if (event === 'open') {
        callback();
      }
    }
  },
  Schema,
  model: function(name, schema) {
    if (compiledModels[name]) {
      return compiledModels[name];
    }
    const modelClass = createModelClass(name, schema);
    compiledModels[name] = modelClass;
    return modelClass;
  },
  models: {},
  Types: {
    ObjectId
  },
  isValidObjectId: function(id) {
    if (!id) return false;
    return /^[0-9a-fA-F]{24}$/.test(id.toString());
  }
};

module.exports = mongooseMock;
