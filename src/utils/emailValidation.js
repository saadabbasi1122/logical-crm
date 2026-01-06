/**
 * Email validation utility function
 * Provides consistent email validation with standardized error messages
 * Validates emails with proper TLDs (Top Level Domains) like .com, .net, .org, .edu, .gov, .pk, .uk, .in, etc.
 */

/**
 * Validates an email address with proper TLD validation
 * Supports:
 * - Personal emails: gmail.com, hotmail.com, yahoo.com, etc.
 * - Business emails: company.com, company.net, company.org, etc.
 * - Educational emails: university.edu, school.edu.pk, etc.
 * - Government emails: person.gov.pk, official.gov.pk, etc.
 * - Country-specific TLDs: .pk, .uk, .in, etc.
 *
 * @param {string} email - The email address to validate
 * @param {boolean} required - Whether the email field is required
 * @returns {string|null} - Error message if invalid, null if valid
 */
export const validateEmail = (email, required = false) => {
  // Check if email is required and empty
  if (required && (!email || !email.trim())) {
    return "Email is required";
  }

  // If not required and empty, it's valid
  if (!email || !email.trim()) {
    return null;
  }

  const trimmedEmail = email.trim();

  // Validate email format with proper TLD
  // Pattern: local-part@domain.tld or local-part@domain.tld.country
  // TLD must be at least 2 characters (letters only)
  // Supports multi-part TLDs like .edu.pk, .gov.pk, .co.uk, etc.
  const emailRegex = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}(\.[a-zA-Z]{2,})*$/;

  if (!emailRegex.test(trimmedEmail)) {
    return "Invalid email format. Must include a valid domain (e.g., example@gmail.com, info@company.com)";
  }

  // Additional validation: Ensure domain part is reasonable
  const parts = trimmedEmail.split("@");
  if (parts.length !== 2) {
    return "Invalid email format. Must include a valid domain (e.g., example@gmail.com, info@company.com)";
  }

  const domain = parts[1];
  const domainParts = domain.split(".");

  // Must have at least domain name and TLD
  if (domainParts.length < 2) {
    return "Invalid email format. Must include a valid domain (e.g., example@gmail.com, info@company.com)";
  }

  // Check that TLD is valid (at least 2 characters, letters only)
  const tld = domainParts[domainParts.length - 1];
  if (!/^[a-zA-Z]{2,}$/.test(tld)) {
    return "Invalid email format. Domain must end with a valid extension (e.g., .com, .net, .org, .edu, .gov, .pk, .uk, .in)";
  }

  return null;
};

/**
 * Email regex pattern for reuse
 * Validates emails with proper TLD (Top Level Domain)
 * Supports: .com, .net, .org, .edu, .gov, .pk, .uk, .in, and multi-part TLDs like .edu.pk, .gov.pk, .co.uk
 */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}(\.[a-zA-Z]{2,})*$/;
