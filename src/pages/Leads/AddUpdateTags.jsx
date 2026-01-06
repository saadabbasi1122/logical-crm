import React, { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import api from "../../lib/api";
import { getTagsDrd } from "../../services/tagService";
import { X, Tag, Plus } from "lucide-react";

function AddUpdateTags({ formData, setFormData }) {
  const [tags, setTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [tagNamesMap, setTagNamesMap] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [filteredTags, setFilteredTags] = useState([]);
  const [isCreatingTag, setIsCreatingTag] = useState(false);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);
  const hasInitializedRef = useRef(false);

  // Initialize selectedTags from formData only once
  useEffect(() => {
    if (!hasInitializedRef.current && formData?.tags) {
      const ids = [];
      const names = {};
      formData.tags.forEach((tag) => {
        const id = typeof tag === "string" ? tag : tag._id;
        const name = typeof tag === "object" && tag.name ? tag.name : null;
        ids.push(id);
        if (name) names[id] = name;
      });
      setSelectedTags(ids);
      setTagNamesMap(names);
      hasInitializedRef.current = true;
    }
  }, [formData]);

  // Sync selectedTags to formData
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      tags: selectedTags,
    }));
  }, [selectedTags, setFormData]);

  // Load all tags
  useEffect(() => {
    const loadTags = async () => {
      try {
        const res = await api.get("/job_helpers/tag/drd");
        if (res.status === 200 || res.status === 201) {
          setTags(res.data.data);
        }
      } catch (err) {
        console.error(err);
      }
    };
    loadTags();
  }, []);

  // Filter tags on search or selection
  useEffect(() => {
    let filtered = tags.filter((tag) => !selectedTags.includes(tag._id));
    if (searchTerm.trim()) {
      filtered = filtered.filter((tag) =>
        tag.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredTags(filtered);
  }, [searchTerm, tags, selectedTags]);

  const handleCreateNewTag = async () => {
    if (!searchTerm.trim()) return;

    setIsCreatingTag(true);
    try {
      const payload = {
        name: searchTerm.trim(),
        color: "#5af73b",
      };
      const response = await api.post("tag", payload);
      if (response.status === 200 || response.status === 201) {
        const newTag = response.data?.data;

        setTags((prev) => [...prev, newTag]);
        setSelectedTags((prev) => [...prev, newTag._id]);
        setTagNamesMap((prev) => ({
          ...prev,
          [newTag._id]: newTag.name || "Unnamed Tag",
        }));
        setSearchTerm("");
        setShowDropdown(false);

        return newTag;
      } else {
        throw new Error(response.data?.message || "Failed to create tag");
      }
    } catch (error) {
      console.error("Error creating tag:", error);
      toast.error(error.response?.data?.message || "Failed to create tag");
    } finally {
      setIsCreatingTag(false);
    }
  };

  const handleTagSelect = (tag) => {
    if (!selectedTags.includes(tag._id)) {
      setSelectedTags((prev) => [...prev, tag._id]);
    }
    setSearchTerm("");
    setShowDropdown(false);
  };

  const handleRemoveTag = (tagId) => {
    setSelectedTags((prev) => prev.filter((id) => id !== tagId));
  };

  const getTagName = (tagId) => {
    const tag = tags.find((t) => t._id === tagId);
    return tag?.name || tagNamesMap[tagId] || tagId;
  };

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      const clickedElement = event.target;
      const isClickInside =
        (dropdownRef.current && dropdownRef.current.contains(clickedElement)) ||
        (inputRef.current && inputRef.current.contains(clickedElement));

      if (!isClickInside) {
        setShowDropdown(false);
      }
    };

    // Use capture phase to catch the event before it bubbles up
    document.addEventListener("mousedown", handleClickOutside, true);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside, true);
    };
  }, []);

  return (
    <div className="bg-white p-4 mb-4 border border-gray-200 rounded-sm dark:bg-gray-900 dark:text-white">
      <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3 flex items-center">
        <Tag className="h-4 w-4 mr-2 text-gray-500 dark:text-white" />
        TAGS
      </h3>

      <div className="relative">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            placeholder="Search or create tags..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
          />

          {/* Selected tags */}
          <div className="flex flex-wrap gap-2 mt-2">
            {selectedTags.map((tagId) => (
              <div
                key={tagId}
                className="inline-flex items-center bg-blue-50 text-blue-700 text-xs px-3 py-1 rounded-full border border-blue-100"
              >
                {getTagName(tagId)}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveTag(tagId);
                  }}
                  className="ml-1.5 text-blue-400 hover:text-blue-600 flex-shrink-0"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>

          {/* Dropdown */}
          {showDropdown && (
            <div
              ref={dropdownRef}
              className="absolute z-10 mt-1 w-full bg-white shadow-lg rounded-md py-1 max-h-60 overflow-y-auto border border-gray-200"
            >
              {filteredTags.length > 0 ? (
                filteredTags.map((tag) => (
                  <div
                    key={tag._id}
                    className="px-3 py-2 text-sm hover:bg-gray-50 cursor-pointer flex items-center"
                    onClick={() => handleTagSelect(tag)}
                  >
                    <Tag className="h-4 w-4 mr-2 text-gray-400" />
                    <span className="text-gray-700">{tag.name}</span>
                  </div>
                ))
              ) : searchTerm.trim() ? (
                <div
                  className="px-3 py-2 text-blue-600 hover:bg-gray-50 cursor-pointer flex items-center text-sm"
                  onClick={handleCreateNewTag}
                >
                  {isCreatingTag ? (
                    <span className="flex items-center">
                      <svg
                        className="animate-spin mr-2 h-4 w-4 text-blue-500"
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
                      Creating...
                    </span>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      <span>Create "{searchTerm}"</span>
                    </>
                  )}
                </div>
              ) : (
                <div className="px-3 py-2 text-sm text-gray-500">
                  Type to search for tags
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AddUpdateTags;
