import React, { useMemo, useState } from "react";
import { Toaster } from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import { useNavigate } from "react-router-dom";
import { LucideAudioWaveform, UploadCloud } from "lucide-react";
import { validateEmail } from "../../utils/emailValidation";

export default function CreateLead() {
  const navigate = useNavigate();
  const handleBack = () => navigate("/lead");

  const industries = useMemo(
    () => ["Towing", "Insurance", "Auto", "Logistics", "Other"],
    []
  );

  const [form, setForm] = useState({
    siteName: "",
    industry: industries[0],
    typeOfCall: "COD",
    leadNumber: "",
    firstName: "",
    email: "",
    phone: "",
    altPhone: "",
    licenseDot: "",
    services: new Set(),
    instructions: "",
    pickupAddress: "",
    zip1: "",
    zip2: "",
    zip3: "",
  });
  const [errors, setErrors] = useState({});

  const serviceOptions = [
    "Tow Service",
    "Winchout",
    "Jump Start",
    "Tire Change",
    "Car Lockout",
    "Gas Delivery",
    "Battery Replacement",
    "Tire Replacement",
    "Tire Inflation",
    "Two-way Tow",
    "Special Request",
    "Mobile Mechanic",
    "Locksmith",
    "Load/Unload",
    "Storage",
    "Auto-Transport",
    "Non-Vehicle Tow",
    "Windshield Service",
    "Chimney Service",
    "Glass Service",
    "Home Service",
  ];

  const toggleService = (name) => {
    setForm((prev) => {
      const next = new Set(prev.services);
      next.has(name) ? next.delete(name) : next.add(name);
      return { ...prev, services: next };
    });
  };

  const handleChange = (key) => (e) => {
    const value = e.target.value;
    setForm((p) => ({ ...p, [key]: value }));
    
    // Validate email if it's the email field and has a value
    if (key === "email" && value && value.trim()) {
      const emailError = validateEmail(value, false);
      if (emailError) {
        setErrors((prev) => ({ ...prev, [key]: emailError }));
      } else {
        // Clear error if email is valid
        if (errors[key]) {
          const newErrors = { ...errors };
          delete newErrors[key];
          setErrors(newErrors);
        }
      }
    } else if (key === "email" && (!value || !value.trim())) {
      // Clear error if field is empty (since it's optional)
      if (errors[key]) {
        const newErrors = { ...errors };
        delete newErrors[key];
        setErrors(newErrors);
      }
    }
  };

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={handleBack}
        buttonTitle="Back to Lead"
        addIcon="back"
        showRefresh={false}
        title={
          <span className="flex items-center gap-2 text-sm lg:text-base">
            <LucideAudioWaveform className="  w-6  h-6" /> Creating Leads
          </span>
        }
      />

      <div className="bg-white my-3 border rounded p-4 sm:p-6">
        {/* Top Row: Site, Industry */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 border-b border-gray-300  pb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Site Name
            </label>
            <input
              type="text"
              value={form.siteName}
              onChange={handleChange("siteName")}
              className="w-full px-3 py-2 border rounded "
              placeholder="Enter site name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Industry
            </label>
            <div className="relative">
              <select
                value={form.industry}
                onChange={handleChange("industry")}
                className="w-full appearance-none px-3 py-2 border rounded "
              >
                {industries.map((it) => (
                  <option key={it} value={it}>
                    {it}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400">
                ▾
              </div>
            </div>
          </div>
        </div>

        {/* Type of Call and Lead Number */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-end bg-gray-50 p-6 rounded-md ">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type of Call
            </label>
            <div className="inline-flex items-center bg-gray-50 border rounded-lg p-1">
              <label
                className={`cursor-pointer px-4 py-2 rounded-md transition-colors select-none flex items-center gap-2 ${
                  form.typeOfCall === "COD"
                    ? "bg-white text-primary"
                    : "text-gray-800"
                }`}
              >
                <input
                  type="radio"
                  name="typeOfCall"
                  value="COD"
                  checked={form.typeOfCall === "COD"}
                  onChange={() => setForm((p) => ({ ...p, typeOfCall: "COD" }))}
                  className="sr-only"
                />
                <span
                  className={`w-3 h-3 rounded-full border ${
                    form.typeOfCall === "COD"
                      ? "border-primary bg-primary"
                      : "border-gray-400 bg-white"
                  }`}
                />
                <span className="text-sm">C.O.D</span>
              </label>

              <label
                className={`cursor-pointer px-4 py-2 rounded-md transition-colors select-none flex items-center gap-2  ${
                  form.typeOfCall === "Insurance"
                    ? "bg-white text-primary"
                    : "text-gray-800"
                }`}
              >
                <input
                  type="radio"
                  name="typeOfCall"
                  value="Insurance"
                  checked={form.typeOfCall === "Insurance"}
                  onChange={() =>
                    setForm((p) => ({ ...p, typeOfCall: "Insurance" }))
                  }
                  className="sr-only"
                />
                <span
                  className={`w-3 h-3 rounded-full border ${
                    form.typeOfCall === "Insurance"
                      ? "border-primary bg-primary"
                      : "border-gray-400 bg-white"
                  }`}
                />
                <span className="text-sm">Insurance</span>
              </label>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Lead Number
            </label>
            <input
              type="text"
              value={form.leadNumber}
              onChange={handleChange("leadNumber")}
              className="w-full px-3 py-2 border rounded   bg-white "
              placeholder="Auto / Enter"
            />
          </div>
        </div>

        {/* Contact Row */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-5 gap-4 bg-gray-50 p-6 rounded-md ">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              First Name
            </label>
            <input
              type="text"
              value={form.firstName}
              onChange={handleChange("firstName")}
              className="w-full px-3 py-2 border rounded bg-white "
              placeholder="First Name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Id
            </label>
            <div>
              <input
                type="email"
                value={form.email}
                onChange={handleChange("email")}
                className={`w-full px-3 py-2 border rounded bg-white ${
                  errors.email
                    ? "border-red-500 focus:ring-red-200"
                    : "border-gray-300 focus:ring-primary"
                } focus:outline-none focus:ring-2`}
                placeholder="example@gmail.com"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={handleChange("phone")}
              className="w-full px-3 py-2 border rounded bg-white "
              placeholder="Phone Number"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Alternative Number
            </label>
            <input
              type="tel"
              value={form.altPhone}
              onChange={handleChange("altPhone")}
              className="w-full px-3 py-2 border rounded bg-white "
              placeholder="Alternative Number"
            />
          </div>

          {/* License/DOT */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              License Number/DOT
            </label>
            <input
              type="text"
              value={form.licenseDot}
              onChange={handleChange("licenseDot")}
              className="w-full px-3 py-2 border rounded bg-white "
              placeholder="License or DOT"
            />
          </div>
        </div>

        {/* Type of Service */}
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Type Of Service:
          </label>
          <div className="bg-gray-50  rounded-lg p-6">
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 xl:grid-cols-7 gap-3">
              {serviceOptions.map((opt) => {
                const checked = form.services.has(opt);
                return (
                  <label
                    key={opt}
                    className={`cursor-pointer flex items-center gap-3 text-sm rounded-md px-4 py-2 border transition-colors ${
                      checked
                        ? "bg-white ring-1 ring-primary/40"
                        : "bg-gray-100"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleService(opt)}
                      className="sr-only"
                    />
                    <span
                      className={`w-3 h-3 rounded-full border ${
                        checked
                          ? "border-primary bg-primary"
                          : "border-gray-400 bg-white"
                      }`}
                    />
                    <span className="text-gray-800">{opt}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Additional Info & Request Photo */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          <div className="flex flex-col">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional Info/Instructions:
            </label>
            <div className=" rounded-md   flex-1">
              <div className="relative bg-white border rounded-md h-60">
                <textarea
                  value={form.instructions}
                  onChange={handleChange("instructions")}
                  className="absolute inset-0 w-full h-full bg-transparent outline-none resize-none rounded-md p-4"
                  placeholder="Type additional info or instructions..."
                />
                <div className="absolute bottom-3 right-3 flex items-center gap-3">
                  <button
                    type="button"
                    className="px-4 py-2 text-sm rounded bg-primary hover:bg-primary/80 transition-all cursor-pointer duration-200 text-white"
                  >
                    Browser
                  </button>
                  <button
                    type="button"
                    className="px-4 py-2 text-sm rounded bg-slate-800 hover:bg-slate-900 text-white cursor-pointer "
                  >
                    Send Link
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Request for photo: (Only if needed)
            </label>
            <div className="bg-white rounded-md p-3 border flex-1">
              <div className="border-2 border-dashed border-gray-300 rounded-md p-6 h-44 flex items-center justify-center text-sm text-gray-700">
                <div className="flex items-center gap-2 text-xl ">
                  <UploadCloud className="w-8 h-8 text-gray-400" />
                  <span>
                    Drop files to Attach, or{" "}
                    <a className="text-blue-600 underline cursor-pointer">
                      browse
                    </a>
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="mt-2 text-sm text-gray-600 hover:text-gray-800"
              >
                Send Link
              </button>
            </div>
          </div>
        </div>

        {/* Location */}
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Location:
          </label>
          <div className="bg-gray-50 rounded-md p-6">
            <div>
              <input
                type="text"
                value={form.pickupAddress}
                onChange={handleChange("pickupAddress")}
                className="w-full px-3 py-2 border rounded bg-white "
                placeholder="Pickup Address"
              />
            </div>

            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <input
                  type="text"
                  value={form.zip1}
                  onChange={handleChange("zip1")}
                  className="w-full px-3 py-2 border rounded bg-white"
                  placeholder="Zip Code"
                />
              </div>
              <div>
                <input
                  type="text"
                  value={form.zip2}
                  onChange={handleChange("zip2")}
                  className="w-full px-3 py-2 border rounded bg-white "
                  placeholder="Zip Code"
                />
              </div>
              <div>
                <input
                  type="text"
                  value={form.zip3}
                  onChange={handleChange("zip3")}
                  className="w-full px-3 py-2 border rounded bg-white "
                  placeholder="Zip Code"
                />
              </div>
            </div>

            <div className="mt-3">
              <button
                type="button"
                className="px-4 py-2 text-sm rounded bg-slate-500 hover:bg-slate-600 cursor-pointer text-white"
              >
                Send Location Link
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            className="px-5 py-2 bg-primary hover:bg-primary/80 transition-all duration-200 cursor-pointer text-white rounded"
          >
            Get Quote
          </button>
        </div>
      </div>
    </div>
  );
}
