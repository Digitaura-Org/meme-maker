/**
 * Country and city for an IP address, from the DB-IP Lite database in node_modules.
 * Lookups happen on this server: visitor addresses are never sent to another service.
 * To refresh the data: npm update @ip-location-db/dbip-city-mmdb
 */
import { readFile } from "fs/promises";
import { createRequire } from "module";
import { isIPv6 } from "net";
import { Reader } from "mmdb-lib";

interface CityRecord {
  country_code?: string;
  state1?: string;
  city?: string;
}

export interface Location {
  country: string | null;
  region: string | null;
  city: string | null;
}

const require = createRequire(import.meta.url);
const UNKNOWN: Location = { country: null, region: null, city: null };
const readers = new Map<string, Promise<Reader<any> | null>>();

/** Each file is about 70 MB, so it is read once, the first time it's needed. */
function openDatabase(version: "ipv4" | "ipv6") {
  let reader = readers.get(version);
  if (!reader) {
    reader = (async () => {
      try {
        return new Reader<any>(await readFile(require.resolve(`@ip-location-db/dbip-city-mmdb/dbip-city-${version}.mmdb`)));
      } catch (error) {
        console.error(`Visitor locations unavailable (${version}):`, error);
        return null;
      }
    })();
    readers.set(version, reader);
  }
  return reader;
}

export async function locate(ip: string): Promise<Location> {
  try {
    const reader = await openDatabase(isIPv6(ip) ? "ipv6" : "ipv4");
    const record = reader?.get(ip) as CityRecord | null | undefined;
    if (!record) return UNKNOWN;
    return { country: record.country_code || null, region: record.state1 || null, city: record.city || null };
  } catch {
    return UNKNOWN;
  }
}
