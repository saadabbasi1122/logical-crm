import React from "react";
import PageHeader from "../../components/PageHeader";
const Section = ({ title, children }) => (
  <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-4">
    <h2 className="text-base font-semibold mb-3 text-gray-900 dark:text-white">
      {title}
    </h2>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      {children}
    </div>
  </div>
);
const Card = ({ label, icon }) => (
  <button className="w-full text-left bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors overflow-hidden">
    <div className="flex items-center justify-between px-3 py-2">
      <div className="text-sm text-gray-700 dark:text-gray-300">{label}</div>
      <div className="text-gray-400">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12" y2="16"></line>
        </svg>
      </div>
    </div>
    <div className="h-1 bg-amber-300 w-full"></div>
  </button>
);

export default function Reports() {
  return (
    <>
      <PageHeader title="Reports" />
      <div className="pb-6 mt-4 ">
        <Section title="Reports">
          <Card label="Commissions" />
          <Card label="Vendors Balance" />
          <Card label="APIs Report" />
          <Card label="Vendors Invoice" />
          <Card label="Job Progress Report" />
          <Card label="Industry Wise Business Status" />
          <Card label="Last Touch" />
          <Card label="Web Queries Report" />
          <Card label="Vendors locations by industry" />
          <Card label="User Activity Logs" />
        </Section>
        <Section title="Call Center">
          <Card label="Agent Performance" />
          <Card label="Call Summary" />
          <Card label="APIs Report" />
          <Card label="Inbound forwarding report" />
          <Card label="Missed Call Report" />
          <Card label="Lead Buyer Call Logs" />
        </Section>
        <Section title="Domains">
          <Card label="Vendor Location Report" />
          <Card label="Domain data report" />
          <Card label="ooo status report" />
        </Section>
        <Section title="Coming Soon">
          <Card label="login IP" />
          <Card label="Agentless" />
          <Card label="Multiple Login" />
          <Card label="Sales" />
          <Card label="Transaction" />
          <Card label="Online User" />
          <Card label="Job Statistics" />
          <Card label="Balances" />
        </Section>
        <Section title="8x8">
          <Card label="Company Summary" />
          <Card label="Extension Summary" />
          <Card label="Call Detail Records" />
          <Card label="Calls by DID" />
        </Section>
      </div>
    </>
  );
}
