import React, { useState } from "react";
import { useDarkMode } from "../../lib/useDarkMode";
import MUIDataTable from "../../components/DataTable/muigrid";
import CustomSelect from "../../components/ui/CustomSelect";
import PhoneInput from "../../components/ui/PhoneInput";
import { Edit, Save } from "lucide-react";
import { validateEmail } from "../../utils/emailValidation";

const BasicInformation = () => {
  const [isDarkMode] = useDarkMode();
  const [formData, setFormData] = useState({
    parentVendor: "",
    companyName: "",
    firstName: "",
    lastName: "",
    jobNotificationPhone: "",
    jobNotificationPhone2: "",
    corporatePhone: "",
    jobNotificationEmail: "",
    techPercentage: "",
    address: "",
    country: "",
    searchZip: "",
    city: "",
    state: "",
    uniqueSmsDid: "",
    smsRecipientsPhoneNumber: "",
    clientPhoneMasking: "Yes",
    vendorType: "",
  });

  const [selectedIndustries, setSelectedIndustries] = useState("");
  const [selectedCategories, setSelectedCategories] = useState("");
  const [assignedLocations, setAssignedLocations] = useState(["Towing"]);
  const [unassignedLocations, setUnassignedLocations] = useState([
    "Locksmith",
    "Carpet Cleaning",
    "Chimney Sweeping",
  ]);

  const [records, setRecords] = useState([
    {
      id: 1,
      sr: 1,
      industries: "Towing",
      totalState: 5,
      totalCities: 5,
      totalZipCode: 7,
      emailParticipants: [
        "sameer@interbitsolutions.com",
        "vishnu@interbitsolutions.com",
        "pratham@interbitsolutions.com",
      ],
    },
  ]);

  const [paginationModel, setPaginationModel] = useState({
    page: 1,
    pageSize: 25,
  });

  // Mock data for dropdowns
  const parentVendorOptions = [
    { value: "vendor1", label: "Vendor 1" },
    { value: "vendor2", label: "Vendor 2" },
  ];

  const vendorTypeOptions = [
    { value: "type1", label: "Type 1" },
    { value: "type2", label: "Type 2" },
  ];

  const industryOptions = [
    { value: "towing", label: "Towing" },
    { value: "locksmith", label: "Locksmith" },
    { value: "carpet", label: "Carpet Cleaning" },
    { value: "chimney", label: "Chimney Sweeping" },
  ];

  const categoryOptions = [
    { value: "cat1", label: "Category 1" },
    { value: "cat2", label: "Category 2" },
  ];

  const techPercentageOptions = [
    { value: "10", label: "10%" },
    { value: "15", label: "15%" },
    { value: "20", label: "20%" },
  ];

  // Records table columns
  const recordsColumns = [
    {
      field: "sr",
      headerName: "SR.",
      width: 80,
      sortable: false,
      headerAlign: "center",
      align: "center",
    },
    {
      field: "action",
      headerName: "Action",
      width: 100,
      sortable: false,
      headerAlign: "center",
      align: "center",
      renderCell: () => (
        <button className="text-primary hover:text-white bg-primary/20 hover:bg-primary cursor-pointer rounded-md p-1">
          <Edit size={16} />
        </button>
      ),
    },
    {
      field: "industries",
      headerName: "Industries",
      width: 120,
      sortable: false,
      headerAlign: "center",
      align: "center",
    },
    {
      field: "totalState",
      headerName: "Total State",
      width: 120,
      sortable: false,
      headerAlign: "center",
      align: "center",
    },
    {
      field: "totalCities",
      headerName: "Total Cities",
      width: 120,
      sortable: false,
      headerAlign: "center",
      align: "center",
    },
    {
      field: "totalZipCode",
      headerName: "Total Zip Code",
      width: 140,
      sortable: false,
      headerAlign: "center",
      align: "center",
    },
    {
      field: "emailParticipants",
      headerName: "Email Participants",
      flex: 1,
      minWidth: 360,
      sortable: false,
      headerAlign: "start",
      align: "left",
      renderCell: (params) => (
        <div className="text-sm leading-5 whitespace-normal break-words">
          {params.value.map((email, index) => (
            <div key={index} className="mb-0.5">{`${index + 1}. ${email}`}</div>
          ))}
        </div>
      ),
    },
  ];

  const [errors, setErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    
    // Validate email if it's the email field and has a value
    if (name === "jobNotificationEmail" && value && value.trim()) {
      const emailError = validateEmail(value, false);
      if (emailError) {
        setErrors((prev) => ({ ...prev, [name]: emailError }));
      } else {
        // Clear error if email is valid
        if (errors[name]) {
          const newErrors = { ...errors };
          delete newErrors[name];
          setErrors(newErrors);
        }
      }
    } else if (name === "jobNotificationEmail" && (!value || !value.trim())) {
      // Clear error if field is empty (since it's optional)
      if (errors[name]) {
        const newErrors = { ...errors };
        delete newErrors[name];
        setErrors(newErrors);
      }
    }
  };

  const handleSelectChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleLocationToggle = (location, isAssigned) => {
    if (isAssigned) {
      setAssignedLocations((prev) => prev.filter((loc) => loc !== location));
      setUnassignedLocations((prev) => [...prev, location]);
    } else {
      setUnassignedLocations((prev) => prev.filter((loc) => loc !== location));
      setAssignedLocations((prev) => [...prev, location]);
    }
  };

  const handleSaveInfo = () => {
    console.log("Saving info...", {
      selectedIndustries,
      selectedCategories,
      assignedLocations,
      unassignedLocations,
    });
  };

  return (
    <div
      className={`min-h-screen ${isDarkMode ? "bg-gray-900" : "bg-gray-100"}`}
    >
      <div className="p-6">
        <h1
          className={`text-2xl font-bold mb-6 ${
            isDarkMode ? "text-white" : "text-gray-800"
          }`}
        >
          Basic Information
        </h1>

        <div
          className={`rounded-lg p-6 mb-6 ${
            isDarkMode ? "bg-gray-800" : "bg-white"
          }`}
        >
          <h2
            className={`text-lg font-semibold mb-4 ${
              isDarkMode ? "text-white" : "text-gray-800"
            }`}
          >
            Basic Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <CustomSelect
              name="parentVendor"
              options={parentVendorOptions}
              valueProp="value"
              labelProp="label"
              value={formData.parentVendor}
              onChange={(value) => handleSelectChange("parentVendor", value)}
              defaultOption="Parent Vendor"
            />

            <input
              name="companyName"
              placeholder="Company Name"
              value={formData.companyName}
              onChange={handleInputChange}
              className="w-full h-[42px] px-3 py-0 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-800 dark:text-white"
            />

            <input
              name="firstName"
              placeholder="First Name"
              value={formData.firstName}
              onChange={handleInputChange}
              className="w-full h-[42px] px-3 py-0 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-800 dark:text-white"
            />

            <input
              name="lastName"
              placeholder="Last Name"
              value={formData.lastName}
              onChange={handleInputChange}
              className="w-full h-[42px] px-3 py-0 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-800 dark:text-white"
            />

            <PhoneInput
              value={formData.jobNotificationPhone}
              onChange={(v) => handleSelectChange("jobNotificationPhone", v)}
              placeholder="Job Notification Phone"
              className="w-full"
            />

            <PhoneInput
              value={formData.jobNotificationPhone2}
              onChange={(v) => handleSelectChange("jobNotificationPhone2", v)}
              placeholder="Job Notification Phone 2"
              className="w-full"
            />

            {/* Row 2 */}
            <PhoneInput
              value={formData.corporatePhone}
              onChange={(v) => handleSelectChange("corporatePhone", v)}
              placeholder="Corporate Phone"
              className="w-full"
            />

            <div className="w-full">
              <input
                name="jobNotificationEmail"
                placeholder="example@gmail.com"
                type="email"
                value={formData.jobNotificationEmail}
                onChange={handleInputChange}
                className={`w-full h-[42px] px-3 py-0 border ${
                  errors.jobNotificationEmail
                    ? "border-red-500 focus:ring-red-200"
                    : "border-gray-300 dark:border-gray-700 focus:ring-primary"
                } rounded-md shadow-sm focus:outline-none focus:ring-2 focus:border-primary bg-white dark:bg-gray-800 dark:text-white`}
              />
              {errors.jobNotificationEmail && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.jobNotificationEmail}
                </p>
              )}
            </div>

            <CustomSelect
              name="techPercentage"
              options={techPercentageOptions}
              valueProp="value"
              labelProp="label"
              value={formData.techPercentage}
              onChange={(value) => handleSelectChange("techPercentage", value)}
              defaultOption="Tech Percentage(%)"
            />

            <input
              name="address"
              placeholder="Address"
              value={formData.address}
              onChange={handleInputChange}
              className="w-full h-[42px] px-3 py-0 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-800 dark:text-white"
            />

            <input
              name="country"
              placeholder="Country"
              value={formData.country}
              onChange={handleInputChange}
              className="w-full h-[42px] px-3 py-0 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-800 dark:text-white"
            />

            <input
              name="searchZip"
              placeholder="Search Zip"
              value={formData.searchZip}
              onChange={handleInputChange}
              className="w-full h-[42px] px-3 py-0 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-800 dark:text-white"
            />

            {/* Row 3 */}
            <input
              name="city"
              placeholder="City"
              value={formData.city}
              onChange={handleInputChange}
              className="w-full h-[42px] px-3 py-0 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-800 dark:text-white"
            />

            <input
              name="state"
              placeholder="State"
              value={formData.state}
              onChange={handleInputChange}
              className="w-full h-[42px] px-3 py-0 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-800 dark:text-white"
            />

            <PhoneInput
              value={formData.uniqueSmsDid}
              onChange={(v) => handleSelectChange("uniqueSmsDid", v)}
              placeholder="Unique SMS DID"
              className="w-full"
            />

            <PhoneInput
              value={formData.smsRecipientsPhoneNumber}
              onChange={(v) =>
                handleSelectChange("smsRecipientsPhoneNumber", v)
              }
              placeholder="SMS Recipients Phone Number"
              className="w-full"
            />

            <div>
              <div className="flex justify-between items-center text-center ">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 ">
                  Client Phone Masking
                </span>
                <div className="flex space-x-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="clientPhoneMasking"
                      value="Yes"
                      checked={formData.clientPhoneMasking === "Yes"}
                      onChange={handleInputChange}
                      className="mr-2"
                    />
                    Yes
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="clientPhoneMasking"
                      value="No"
                      checked={formData.clientPhoneMasking === "No"}
                      onChange={handleInputChange}
                      className="mr-2"
                    />
                    No
                  </label>
                </div>
              </div>
            </div>

            <CustomSelect
              name="vendorType"
              options={vendorTypeOptions}
              valueProp="value"
              labelProp="label"
              value={formData.vendorType}
              onChange={(value) => handleSelectChange("vendorType", value)}
              defaultOption="Vendor Type"
            />
          </div>
        </div>

        {/* Location Information Section */}
        <div
          className={`rounded-lg p-6 mb-6 ${
            isDarkMode ? "bg-gray-800" : "bg-white"
          }`}
        >
          <h2
            className={`text-lg font-semibold mb-4 ${
              isDarkMode ? "text-white" : "text-gray-800"
            }`}
          >
            Location Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 items-center gap-4 mb-6">
            <div className="flex-1 min-w-[200px]">
              <CustomSelect
                name="selectedIndustries"
                options={industryOptions}
                valueProp="value"
                labelProp="label"
                value={selectedIndustries}
                onChange={setSelectedIndustries}
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <CustomSelect
                name="selectedCategories"
                options={categoryOptions}
                valueProp="value"
                labelProp="label"
                value={selectedCategories}
                onChange={setSelectedCategories}
              />
            </div>
            <button
              onClick={handleSaveInfo}
              className="bg-primary hover:bg-primary/90 text-white px-6 py-2 rounded-md font-medium flex items-center gap-2 w-fit"
            >
              <Save size={16} />
              Save Info
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Location Not Assigned */}
            <div
              className={`p-4 rounded-lg border ${
                isDarkMode
                  ? "bg-gray-700 border-gray-600"
                  : "bg-gray-50 border-gray-200"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3
                  className={`font-medium ${
                    isDarkMode ? "text-white" : "text-gray-800"
                  }`}
                >
                  Location Not Assigned
                </h3>
                <span className="bg-gray-500 text-white text-xs rounded-full px-2 py-1">
                  {unassignedLocations.length}
                </span>
              </div>
              <div className=" flex flex-wrap gap-6  ">
                {unassignedLocations.map((location) => (
                  <label key={location} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={false}
                      onChange={() => handleLocationToggle(location, false)}
                      className="mr-2"
                    />
                    <span
                      className={`text-sm ${
                        isDarkMode ? "text-gray-300" : "text-gray-700"
                      }`}
                    >
                      {location}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Location Assigned */}
            <div
              className={`p-4 rounded-lg border ${
                isDarkMode
                  ? "bg-gray-700 border-gray-600"
                  : "bg-gray-50 border-gray-200"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3
                  className={`font-medium ${
                    isDarkMode ? "text-white" : "text-gray-800"
                  }`}
                >
                  Location Assigned
                </h3>
                <span className="bg-gray-500 text-white text-xs rounded-full px-2 py-1">
                  {assignedLocations.length}
                </span>
              </div>
              <div className=" flex flex-wrap gap-6  ">
                {assignedLocations.map((location) => (
                  <label key={location} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={true}
                      onChange={() => handleLocationToggle(location, true)}
                      className="mr-2"
                    />
                    <span
                      className={`text-sm ${
                        isDarkMode ? "text-gray-300" : "text-gray-700"
                      }`}
                    >
                      {location}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Records Section */}
        <div
          className={`rounded-lg p-6 ${
            isDarkMode ? "bg-gray-800" : "bg-white"
          }`}
        >
          <h2
            className={`text-lg font-semibold mb-4 ${
              isDarkMode ? "text-white" : "text-gray-800"
            }`}
          >
            Records
          </h2>

          <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
            <MUIDataTable
              items={records}
              columnDefs={recordsColumns}
              paginationModel={paginationModel}
              onPaginationModelChange={setPaginationModel}
              pagination="No"
              searchable="No"
              disableColumnMenu="No"
              height="auto"
              displayCount="No"
              showCount="No"
              hideFooter={true}
              gridOptions={() => 110}
              hideTopPageSelector={"Yes"}
              hidePageSelector={"Yes"}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BasicInformation;
