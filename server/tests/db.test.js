import dns from "node:dns";
import { afterEach, describe, expect, it } from "vitest";
import { connectDatabase, describeConnectionError, setDnsServers } from "../src/config/db.js";

describe("setDnsServers", () => {
  const originalServers = dns.getServers();
  afterEach(() => dns.setServers(originalServers));

  it("uses the listed servers and ignores spaces", () => {
    setDnsServers("8.8.8.8, 1.1.1.1");
    expect(dns.getServers()).toEqual(["8.8.8.8", "1.1.1.1"]);
  });

  it("keeps the default servers when the setting is missing or empty", () => {
    setDnsServers(undefined);
    setDnsServers("");
    expect(dns.getServers()).toEqual(originalServers);
  });

  it.each(["not-an-ip", "8.8.8.8,", "8.8.8.8;1.1.1.1"])("rejects the invalid value %s", (value) => {
    expect(() => setDnsServers(value)).toThrow("DNS_SERVERS is not valid");
    expect(dns.getServers()).toEqual(originalServers);
  });
});

describe("describeConnectionError", () => {
  it.each([
    ["DNS problem (ECONNREFUSED)", { name: "Error", code: "ECONNREFUSED", syscall: "querySrv" }],
    ["Login problem", { name: "MongoServerError", code: 8000 }],
    ["Login problem", { name: "MongoServerError", code: 18 }],
    ["Network problem", { name: "MongooseServerSelectionError" }],
    ["Format problem", { name: "MongoParseError" }],
    ["Unexpected problem", { name: "TypeError" }],
  ])("reports %s without the original message", (expected, details) => {
    const error = Object.assign(new Error("secret-user:secret-password"), details);
    const text = describeConnectionError(error);

    expect(text).toContain(expected);
    expect(text).not.toContain("secret");
  });

  it("explains an invalid DNS_SERVERS setting", () => {
    const error = (() => {
      try {
        setDnsServers("not-an-ip");
      } catch (thrown) {
        return thrown;
      }
    })();
    expect(describeConnectionError(error)).toContain("DNS_SERVERS is not valid");
  });

  it("recognises a real format error from the database driver", async () => {
    // A port is not allowed here, so this fails before any network request
    const error = await connectDatabase("mongodb+srv://user:pass@host.example.com:27017").catch((e) => e);
    expect(describeConnectionError(error)).toContain("Format problem");
  });
});
