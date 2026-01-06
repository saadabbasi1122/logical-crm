import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { LoaderCircle } from "lucide-react";
import Modal from "../../../components/ui/Modal";
import FormSelectInput from "../../../components/ui/FormSelectInput";
import FormTextInput from "../../../components/ui/FormTextInput";
import * as Yup from "yup";
import api from "../../../lib/api";
const AssignAgentsModal = ({
  isOpen,
  onClose,
  agentsDrd = [],
  queueName = "Queue",
  cancelButtonRef,
  currentQueue,
  setLoading,
  loading,
}) => {

  const [errors, setErrors] = useState({});
  const [agents, setAgents] = useState([]);
  const [addLoading, setAddLoading] = useState(false);

  // Function to fetch agents for the current queue
  const fetchAgents = async () => {
    if (!currentQueue?.call_center_queue_uuid) return;

    try {
      setLoading(true);
      const response = await api.get(
        `/call_center/cc_queue/${currentQueue.call_center_queue_uuid}/agents`
      );
      setAgents(response?.data?.data?.data?.data || []);
    } catch (error) {
      console.error("Error fetching queue agents:", error);
      toast.error("Failed to load queue agents");
    } finally {
      setLoading(false);
    }
  };

  // Fetch agents when component mounts or queue changes
  useEffect(() => {
    fetchAgents();
  }, [currentQueue?.call_center_queue_uuid]);

  const [formData, setFormData] = useState({
    agent_id: "",
    tier_level: 1,
    tier_position: 1,
    call_center_id: currentQueue?.call_center_queue_uuid,
  });

  const validationSchema = () =>
    Yup.object().shape({
      agent_id: Yup.string()
        .required("Agent is required")
        .typeError("Please select an agent"),
      tier_level: Yup.number()
        .required("Tier level is required")
        .min(1, "Tier level must be at least 1")
        .typeError("Tier level must be a number"),
      tier_position: Yup.number()
        .required("Tier position is required")
        .min(1, "Tier position must be at least 1")
        .typeError("Tier position must be a number"),
    });
  const handleRemoveAgent = async (agentId) => {
    if (!agentId || !currentQueue?.call_center_queue_uuid) return;
    const confirmDelete = window.confirm(
      "Are you sure you want to remove this agent?"
    );
    if (!confirmDelete) return;
    try {
      setLoading(true);
      const response = await api.post(
        `/call_center/cc_queue/agents/unassign`,{
          agent_id: agentId,
          call_center_id: currentQueue?.call_center_queue_uuid,
        }
      );
      if (response.status === 200 || response.status === 201) {
        // Refresh the agents list to ensure UI is in sync with the server
        await fetchAgents();
        toast.success("Agent removed successfully");
      } else {
        throw new Error("Failed to remove agent");
      }
    } catch (error) {
      console.error("Error removing agent:", error);
      toast.error(error.response?.data?.message || "Failed to remove agent");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAddLoading(true);
    try {
      // Clear previous errors
      setErrors({});

      // Validate form data using Yup schema
      await validationSchema().validate(formData, { abortEarly: false });
      const newAgent = {
        agent_id: formData.agent_id,
        tier_level: formData.tier_level,
        tier_position: formData.tier_position,
        call_center_id: currentQueue?.call_center_queue_uuid,
      };
 
      // Call API to save the agent assignment
      const response = await api.post(
        "call_center/cc_queue/agents/assign",
        newAgent
      );

      if (response.status === 200 || response.status === 201) {
        // Reset form
        setFormData({
          agent_id: "",
          tier_level: "",
          tier_position: "",
        });
        await fetchAgents();
        toast.success("Agent assigned successfully");
      } else {
        throw new Error("Failed to assign agent");
      }
    } catch (error) {
      if (error.name === "ValidationError") {
        // Handle Yup validation errors
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else {
        // Handle API or other errors
        console.error("Error assigning agent:", error);
        toast.error(error.response?.data?.error?.error?.error || "Failed to assign agent");
      }
    }
    setAddLoading(false);
  };

  return (
    <Modal
      open={!isOpen}
      cancelButtonRef={cancelButtonRef}
      handleModal={onClose}
      handleModalSubmit={handleSubmit}
      isLoading={loading}
      title={`Assign Agents to ${queueName}`}
      className="max-w-5xl w-full"
    >
      <div className="grid grid-cols-[1.5fr_auto_1.5fr] gap-5">
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Add Agent</h3>
          <div className="space-y-4">
            <FormSelectInput
              name="agent_id"
              label="Agent"
              options={agentsDrd}
              valueProp="call_center_agent_uuid"
              labelProp="agent_name"
              required
              value={formData.agent_id || ""}
              onChange={(val) => setFormData({ ...formData, agent_id: val })}
              defaultOption="Select Agent"
              errors={errors}
            />
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <FormTextInput
                  name="tier_level"
                  label="Tier Level"
                  required
                  errors={errors}
                  value={formData.tier_level || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tier_level: e.target.value,
                    })
                  }
                  placeholder="Enter Tier Level"
                  type="number"
                />
              </div>

              <div>
                <FormTextInput
                  name="tier_position"
                  label="Tier Position"
                  required
                  errors={errors}
                  value={formData.tier_position || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tier_position: e.target.value,
                    })
                  }
                  placeholder="Enter Tier Position"
                  type="number"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              <button
                type="button"
                ref={cancelButtonRef}
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 px-4 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-0 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed min-w-[100px] bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 focus:ring-gray-500 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 dark:border-gray-600"
                disabled={loading}
              >
                Cancel
              </button>

              <button
                onClick={handleSubmit}
                type="button"
                disabled={addLoading}
                className="flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
              >
                {addLoading ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Loading...
                  </>
                ) : (
                  "Add Agent"
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="h-full w-px bg-gray-200 my-2" />
        <div className="pl-6">
          <h3 className="text-lg font-medium mb-4">
            Assigned Agents ({loading ? '...' : agents?.length})
          </h3>
          <div className="border rounded-lg overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <div className="flex flex-col items-center space-y-2">
                  <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm text-gray-500">Loading agents...</p>
                </div>
              </div>
            ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Agent
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Tier Level
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Tier Position
                    </th>
                    <th scope="col" className="relative px-6 py-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {agents?.length > 0 ? (
                    agents?.map((agent) => (
                      <tr key={agent.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {agent?.agent_name}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {agent.tier_level}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {agent.tier_position}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveAgent(agent.call_center_agent_uuid)
                            }
                            className="text-red-600 hover:text-red-900"
                            disabled={loading}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan="4"
                        className="px-6 py-4 text-center text-sm text-gray-500"
                      >
                        No agents assigned yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default AssignAgentsModal;
