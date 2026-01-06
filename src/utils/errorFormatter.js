import { toast } from "react-hot-toast";

export const formatValidationErrors = (error) => {
  // If error is already a string, return it as a general error
  if (typeof error === "string") {
    return { general: error };
  }

  // If error is an array of objects
  if (Array.isArray(error)) {
    return error.reduce((acc, errObj) => {
      // Each item should be an object with a single key-value pair
      const [field, message] = Object.entries(errObj)[0] || [];

      if (field && message) {
        // If the field already has an error, append the new message
        acc[field] = acc[field] ? `${acc[field]} ${message}` : message;
      } else if (typeof errObj === "string") {
        // If the array contains strings, add them as general errors
        acc.general = acc.general ? `${acc.general} ${errObj}` : errObj;
      }

      return acc;
    }, {});
  }

  // If error is an object with an 'errors' property
  if (error?.errors) {
    return formatValidationErrors(error.errors);
  }

  // If error is an object with a 'message' property
  if (error?.message) {
    return { general: error.message };
  }

  // Default case for any other error format
  return { general: "An unknown error occurred" };
};

export const handleApiError = (
  error,
  setErrors,
  defaultMessage = "An error occurred"
) => {
  const errorData = error.response?.data;

  if (errorData?.error) {
    const formattedErrors = formatValidationErrors(errorData.error);
    setErrors(formattedErrors);

    // Show both message and error if both exist
    if (errorData.message && errorData.error) {
      const errorText = Array.isArray(errorData.error)
        ? errorData.error
            .map((err) => {
              if (typeof err === "object") {
                return Object.values(err).join(", ");
              }
              return err;
            })
            .join(", ")
        : typeof errorData.error === "string"
        ? errorData.error
        : JSON.stringify(errorData.error);

      toast.error(`${errorData.message}: ${errorText}`);
    } else if (!Object.keys(formattedErrors).some((key) => key !== "general")) {
      const firstError = Object.values(formattedErrors)[0] || defaultMessage;
      toast.error(firstError);
    }
  } else {
    toast.error(errorData?.message || defaultMessage);
  }
};
