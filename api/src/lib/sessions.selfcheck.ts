import { isMinor } from "../lib/sessions.js";

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

const adultBirthDate = "1990-01-01";
const minorBirthDate = "2015-06-01";

assert(isMinor(adultBirthDate) === false, "Adult should not be minor");
assert(isMinor(minorBirthDate) === true, "Child should be minor");

console.log("sessions self-check passed");
