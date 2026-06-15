import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";
import {
  createProject,
  getUserProjects,
  addBrainItem,
  getProjectBrainItems,
  updateBrainItem,
} from "../services/projectService";
import {
  HiOutlinePlus,
  HiOutlineFolder,
  HiOutlineSearch,
  HiOutlineLink,
  HiOutlineCheckCircle,
  HiOutlineDocumentText,
  HiOutlineCalendar,
  HiOutlineGlobeAlt,
  HiOutlineFolderOpen,
  HiOutlineAcademicCap,
  HiOutlineLightningBolt,
  HiOutlineSparkles,
  HiOutlinePencil,
  HiOutlineX,
} from "react-icons/hi";
import toast from "react-hot-toast";

// AI Search Matching and Response Synthesis Engine (Client-Side RAG)
function getAIAnswer(query, items) {
  if (!query || !query.trim()) return null;
  const cleanQuery = query.toLowerCase().trim();

  // Basic stop words to remove fluff
  const stopWords = new Set([
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "but",
    "by",
    "for",
    "if",
    "in",
    "into",
    "is",
    "it",
    "no",
    "not",
    "of",
    "on",
    "or",
    "such",
    "that",
    "the",
    "their",
    "then",
    "there",
    "these",
    "they",
    "this",
    "to",
    "was",
    "will",
    "with",
    "did",
    "we",
    "why",
    "what",
    "choose",
    "make",
    "made",
    "show",
    "me",
    "tell",
    "about",
    "how",
    "our",
    "us",
    "who",
    "when",
    "where",
    "get",
    "any",
  ]);

  // Split query into keywords
  const tokens = cleanQuery
    .split(/[\s,?.!/]+/)
    .filter((t) => t.length > 1 && !stopWords.has(t));

  // Context checks for common template questions
  const isWhyChoose =
    cleanQuery.includes("why") &&
    (cleanQuery.includes("choose") ||
      cleanQuery.includes("chose") ||
      cleanQuery.includes("select") ||
      cleanQuery.includes("using") ||
      cleanQuery.includes("use"));
  const isDeployment =
    cleanQuery.includes("deploy") ||
    cleanQuery.includes("release") ||
    cleanQuery.includes("hosting") ||
    cleanQuery.includes("publish");
  const isAuth =
    cleanQuery.includes("auth") ||
    cleanQuery.includes("login") ||
    cleanQuery.includes("signin") ||
    cleanQuery.includes("signup") ||
    cleanQuery.includes("security") ||
    cleanQuery.includes("credential");
  const isReact = cleanQuery.includes("react");
  const isFirebase =
    cleanQuery.includes("firebase") ||
    cleanQuery.includes("firestore") ||
    cleanQuery.includes("database");

  // 1. Calculate relevance score for each item
  const scoredItems = items
    .map((item) => {
      let score = 0;
      const title = (item.title || "").toLowerCase();
      const reason = (item.reason || "").toLowerCase();
      const content = (item.content || "").toLowerCase();
      const url = (item.url || "").toLowerCase();
      const description = (item.description || "").toLowerCase();
      const tag = (item.tag || "").toLowerCase();
      const type = item.type;

      tokens.forEach((token) => {
        if (title.includes(token)) score += 15;
        if (tag.includes(token)) score += 10;
        if (type.includes(token)) score += 5;
        if (reason.includes(token)) score += 8;
        if (content.includes(token)) score += 8;
        if (description.includes(token)) score += 8;
        if (url.includes(token)) score += 6;
      });

      // Score boosting for contextual matches
      if (
        isWhyChoose &&
        type === "decision" &&
        (title.includes("choose") ||
          title.includes("chose") ||
          title.includes("using") ||
          title.includes("select") ||
          title.includes("use") ||
          reason.includes("choose") ||
          reason.includes("why"))
      ) {
        score += 18;
      }
      if (
        isDeployment &&
        (title.includes("deploy") ||
          content.includes("deploy") ||
          reason.includes("deploy") ||
          description.includes("deploy"))
      ) {
        score += 15;
      }
      if (
        isAuth &&
        (title.includes("auth") ||
          title.includes("login") ||
          content.includes("auth") ||
          reason.includes("auth") ||
          description.includes("auth"))
      ) {
        score += 15;
      }
      if (
        isReact &&
        (title.includes("react") ||
          url.includes("react") ||
          description.includes("react") ||
          content.includes("react"))
      ) {
        score += 12;
      }
      if (
        isFirebase &&
        (title.includes("firebase") ||
          title.includes("firestore") ||
          url.includes("firebase") ||
          reason.includes("firebase") ||
          content.includes("firebase"))
      ) {
        score += 12;
      }

      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scoredItems.length === 0) {
    return {
      answer: `I searched the project memory for **"${query}"** but couldn't find any relevant decisions, notes, or resources. Try documenting your choices or saving resources first!`,
      matches: [],
    };
  }

  // 2. Synthesize AI structured response based on the top matches
  const topMatch = scoredItems[0].item;
  let answerText = "";

  if (
    query.toLowerCase().includes("why") &&
    (query.toLowerCase().includes("choose") ||
      query.toLowerCase().includes("use") ||
      query.toLowerCase().includes("select"))
  ) {
    const decisions = scoredItems.filter((x) => x.item.type === "decision");
    if (decisions.length > 0) {
      answerText = `Based on project documentation, we made the decision **"${decisions[0].item.title}"** because:\n\n> "${decisions[0].item.reason}"\n\n`;
    } else {
      answerText = `I couldn't find a direct architectural decision on this topic, but the top matching resource is **"${topMatch.title}"**:\n\n${topMatch.reason || topMatch.content || topMatch.description || "No direct reasoning logged."}\n\n`;
    }
  } else if (
    query.toLowerCase().includes("deploy") ||
    query.toLowerCase().includes("hosting")
  ) {
    const notes = scoredItems.filter(
      (x) =>
        x.item.type === "note" &&
        (x.item.title.toLowerCase().includes("deploy") ||
          x.item.content.toLowerCase().includes("deploy")),
    );
    if (notes.length > 0) {
      answerText = `According to our deployment notes for **"${notes[0].item.title}"**:\n\n"${notes[0].item.content}"\n\n`;
    } else {
      answerText = `Here is the deployment reference located in **"${topMatch.title}"**:\n\n${topMatch.content || topMatch.reason || topMatch.description}\n\n`;
    }
  } else if (
    query.toLowerCase().includes("auth") ||
    query.toLowerCase().includes("login") ||
    query.toLowerCase().includes("security")
  ) {
    const authMatches = scoredItems.filter(
      (x) =>
        x.item.title.toLowerCase().includes("auth") ||
        x.item.title.toLowerCase().includes("login") ||
        (x.item.reason && x.item.reason.toLowerCase().includes("auth")) ||
        (x.item.content && x.item.content.toLowerCase().includes("auth")),
    );
    if (authMatches.length > 0) {
      const best = authMatches[0].item;
      answerText = `For authentication and security, the project has recorded **"${best.title}"** (${best.type}):\n\n${best.reason || best.content || best.description}\n\n`;
    } else {
      answerText = `I located authentication-related context in **"${topMatch.title}"**:\n\n${topMatch.reason || topMatch.content || topMatch.description}\n\n`;
    }
  } else {
    // General match type synthesis
    if (topMatch.type === "decision") {
      answerText = `The most relevant architectural decision found is **"${topMatch.title}"**:\n\n> "${topMatch.reason}"\n\n`;
    } else if (topMatch.type === "note") {
      answerText = `According to the documented notes for **"${topMatch.title}"**:\n\n"${topMatch.content}"\n\n`;
    } else {
      answerText = `We vaulted a resource link **[${topMatch.title}](${topMatch.url})** under category *${topMatch.tag}*:\n\n${topMatch.description ? `Description: "${topMatch.description}"` : "Link available above."}\n\n`;
    }
  }

  // Related matches summary
  const relatedDecisions = scoredItems.filter(
    (x) => x.item.type === "decision" && x.item.id !== topMatch.id,
  );
  const relatedResources = scoredItems.filter(
    (x) => x.item.type === "resource" && x.item.id !== topMatch.id,
  );
  const relatedNotes = scoredItems.filter(
    (x) => x.item.type === "note" && x.item.id !== topMatch.id,
  );

  let references = "";
  if (relatedDecisions.length > 0) {
    references +=
      `\n**Related Decisions:**\n` +
      relatedDecisions
        .slice(0, 2)
        .map(
          (x) => `- **${x.item.title}** (${Math.min(99, x.score * 3)}% match)`,
        )
        .join("\n") +
      `\n`;
  }
  if (relatedResources.length > 0) {
    references +=
      `\n**Related Resources:**\n` +
      relatedResources
        .slice(0, 2)
        .map(
          (x) =>
            `- **[${x.item.title}](${x.item.url})** (${x.item.tag}) (${Math.min(99, x.score * 3)}% match)`,
        )
        .join("\n") +
      `\n`;
  }
  if (relatedNotes.length > 0) {
    references +=
      `\n**Related Notes:**\n` +
      relatedNotes
        .slice(0, 2)
        .map(
          (x) => `- **${x.item.title}** (${Math.min(99, x.score * 3)}% match)`,
        )
        .join("\n") +
      `\n`;
  }

  return {
    answer: answerText + references,
    matches: scoredItems,
  };
}

export default function ProjectBrainPage() {
  const { user } = useAuth();
  const EXTENSION_ID = "mfhhnloionmbloediiciafdaaemkdobl";
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [brainItems, setBrainItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [itemsLoading, setItemsLoading] = useState(false);

  // Modal / Creator states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");

  // Active form tabs ('decision', 'resource', 'note')
  const [activeTab, setActiveTab] = useState("decision");

  // Ask Project Brain states
  const [askQuery, setAskQuery] = useState("");
  const [aiAnswer, setAiAnswer] = useState(null);

  // Editing states
  const [editingItem, setEditingItem] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editReason, setEditReason] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editTag, setEditTag] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editContent, setEditContent] = useState("");

  // Decision Form States
  const [decisionTitle, setDecisionTitle] = useState("");
  const [decisionReason, setDecisionReason] = useState("");
  const [decisionDate, setDecisionDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  // Resource Form States
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [resourceTag, setResourceTag] = useState("documentation");
  const [resourceDesc, setResourceDesc] = useState("");

  // Note Form States
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  // Form submitting indicator
  const [submitting, setSubmitting] = useState(false);

  // Fetch projects on mount
  useEffect(() => {
    async function loadProjects() {
      if (!user) return;
      try {
        const list = await getUserProjects(user.uid);
        setProjects(list);
        if (list.length > 0) {
          setSelectedProjectId(list[0].id);
        }
      } catch (err) {
        console.error("Failed to load projects:", err);
        toast.error("Failed to load projects.");
      } finally {
        setLoading(false);
      }
    }
    loadProjects();
  }, [user]);

  // Sync projects details to extension storage for popup access
  useEffect(() => {
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      chrome.storage.local.set({
        projectBrainInfo: {
          selectedProjectId,
          projects: projects.map((p) => ({ id: p.id, name: p.name })),
        },
      });
    } else if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
      try {
        chrome.runtime.sendMessage(
          EXTENSION_ID,
          {
            action: "syncProjects",
            projectBrainInfo: {
              selectedProjectId,
              projects: projects.map((p) => ({ id: p.id, name: p.name })),
            },
          },
          () => {
            if (chrome.runtime.lastError) {
              // Ignore connection error
            }
          }
        );
      } catch (e) {
        // Safe catch
      }
    }
  }, [selectedProjectId, projects]);

  // Fetch brain items whenever project selection changes
  useEffect(() => {
    async function loadItems() {
      if (!user || !selectedProjectId) {
        setBrainItems([]);
        setAiAnswer(null);
        setAskQuery("");
        return;
      }
      setItemsLoading(true);
      try {
        const items = await getProjectBrainItems(user.uid, selectedProjectId);
        setBrainItems(items);
        setAiAnswer(null);
        setAskQuery("");
      } catch (err) {
        console.error("Failed to load brain items:", err);
        toast.error("Failed to load project brain items.");
      } finally {
        setItemsLoading(false);
      }
    }
    loadItems();
  }, [user, selectedProjectId]);

  // Synchronize any pending extension resources saved in local storage to Firebase Firestore
  useEffect(() => {
    if (!user || !projects.length) return;

    async function syncExtensionBrainItems() {
      if (
        typeof chrome !== "undefined" &&
        chrome.storage &&
        chrome.storage.local
      ) {
        chrome.storage.local.get(["pendingBrainItems"], async (result) => {
          const pending = result.pendingBrainItems || [];
          if (pending.length > 0) {
            let count = 0;
            for (const item of pending) {
              try {
                const exists = projects.some((p) => p.id === item.projectId);
                const targetProjId = exists ? item.projectId : projects[0].id;

                await addBrainItem(user.uid, targetProjId, "resource", {
                  title: item.title,
                  url: item.url,
                  tag: item.tag || "bookmark",
                  description:
                    item.description || "Saved from browser extension",
                });
                count++;
              } catch (e) {
                console.error("Failed to sync extension brain item:", e);
              }
            }
            chrome.storage.local.set({ pendingBrainItems: [] });
            if (count > 0) {
              toast.success(
                `Synced ${count} saved resource(s) from extension!`,
              );
              const updated = await getProjectBrainItems(
                user.uid,
                selectedProjectId,
              );
              setBrainItems(updated);
            }
          }
        });
      } else if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
        try {
          chrome.runtime.sendMessage(
            EXTENSION_ID,
            { action: "getPendingItems" },
            async (response) => {
              if (chrome.runtime.lastError || !response) return;
              const pending = response.pendingBrainItems || [];
              if (pending.length > 0) {
                let count = 0;
                for (const item of pending) {
                  try {
                    const exists = projects.some((p) => p.id === item.projectId);
                    const targetProjId = exists ? item.projectId : projects[0].id;

                    await addBrainItem(user.uid, targetProjId, "resource", {
                      title: item.title,
                      url: item.url,
                      tag: item.tag || "bookmark",
                      description:
                        item.description || "Saved from browser extension",
                    });
                    count++;
                  } catch (e) {
                    console.error("Failed to sync external extension brain item:", e);
                  }
                }
                
                chrome.runtime.sendMessage(EXTENSION_ID, { action: "clearPendingItems" });
                
                if (count > 0) {
                  toast.success(
                    `Synced ${count} saved resource(s) from extension!`,
                  );
                  const updated = await getProjectBrainItems(
                    user.uid,
                    selectedProjectId,
                  );
                  setBrainItems(updated);
                }
              }
            }
          );
        } catch (e) {
          // Safe catch
        }
      }
    }

    syncExtensionBrainItems();
  }, [user, projects, selectedProjectId]);

  const selectedProject = useMemo(() => {
    return projects.find((p) => p.id === selectedProjectId);
  }, [projects, selectedProjectId]);

  // Project creator handler
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) {
      toast.error("Project name is required.");
      return;
    }
    try {
      setSubmitting(true);
      const projectId = await createProject(
        user.uid,
        newProjectName,
        newProjectDesc,
      );
      const updatedProjects = await getUserProjects(user.uid);
      setProjects(updatedProjects);
      setSelectedProjectId(projectId);
      setNewProjectName("");
      setNewProjectDesc("");
      setShowCreateModal(false);
      toast.success("Project created! Start adding resources and decisions.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to create project.");
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Decision
  const handleSaveDecision = async (e) => {
    e.preventDefault();
    if (!decisionTitle.trim() || !decisionReason.trim()) {
      toast.error("Please fill in the decision title and rationale.");
      return;
    }
    try {
      setSubmitting(true);
      const itemData = {
        title: decisionTitle,
        reason: decisionReason,
        date: decisionDate,
      };
      await addBrainItem(user.uid, selectedProjectId, "decision", itemData);

      setDecisionTitle("");
      setDecisionReason("");
      setDecisionDate(new Date().toISOString().split("T")[0]);

      const updated = await getProjectBrainItems(user.uid, selectedProjectId);
      setBrainItems(updated);
      toast.success("Decision documented! +20 XP");
    } catch (err) {
      console.error(err);
      toast.error("Failed to document decision.");
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Resource
  const handleSaveResource = async (e) => {
    e.preventDefault();
    if (!resourceTitle.trim() || !resourceUrl.trim()) {
      toast.error("Please fill in the resource title and web address URL.");
      return;
    }
    try {
      setSubmitting(true);
      const itemData = {
        title: resourceTitle,
        url: resourceUrl,
        tag: resourceTag,
        description: resourceDesc,
      };
      await addBrainItem(user.uid, selectedProjectId, "resource", itemData);

      setResourceTitle("");
      setResourceUrl("");
      setResourceTag("documentation");
      setResourceDesc("");

      const updated = await getProjectBrainItems(user.uid, selectedProjectId);
      setBrainItems(updated);
      toast.success("Resource vaulted! +10 XP");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save resource.");
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Note
  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) {
      toast.error("Please write a title and content for your note.");
      return;
    }
    try {
      setSubmitting(true);
      const itemData = {
        title: noteTitle,
        content: noteContent,
      };
      await addBrainItem(user.uid, selectedProjectId, "note", itemData);

      setNoteTitle("");
      setNoteContent("");

      const updated = await getProjectBrainItems(user.uid, selectedProjectId);
      setBrainItems(updated);
      toast.success("Note documented! +15 XP");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save note.");
    } finally {
      setSubmitting(false);
    }
  };

  // Trigger Ask Project Brain AI Search
  const handleAskProjectBrain = (e) => {
    e.preventDefault();
    if (!askQuery.trim()) {
      setAiAnswer(null);
      return;
    }
    const result = getAIAnswer(askQuery, brainItems);
    setAiAnswer(result);
  };

  // Open Edit Modal for a timeline item
  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setEditTitle(item.title || "");
    if (item.type === "decision") {
      setEditReason(item.reason || "");
      setEditDate(item.date || "");
    } else if (item.type === "resource") {
      setEditUrl(item.url || "");
      setEditTag(item.tag || "bookmark");
      setEditDescription(item.description || "");
    } else if (item.type === "note") {
      setEditContent(item.content || "");
    }
  };

  // Submit Edited item changes
  const handleUpdateItem = async (e) => {
    e.preventDefault();
    if (!editingItem) return;

    try {
      setSubmitting(true);
      let updatedData = { title: editTitle };
      if (editingItem.type === "decision") {
        updatedData.reason = editReason;
        updatedData.date = editDate;
      } else if (editingItem.type === "resource") {
        updatedData.url = editUrl;
        updatedData.tag = editTag;
        updatedData.description = editDescription;
      } else if (editingItem.type === "note") {
        updatedData.content = editContent;
      }

      await updateBrainItem(editingItem.id, updatedData);
      setEditingItem(null);
      toast.success("Timeline item updated successfully!");

      const updated = await getProjectBrainItems(user.uid, selectedProjectId);
      setBrainItems(updated);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update item.");
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered timeline display (fallback if not in AI Ask view)
  const displayTimelineItems = useMemo(() => {
    if (aiAnswer) {
      return aiAnswer.matches.map((m) => m.item);
    }
    return brainItems;
  }, [brainItems, aiAnswer]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Project Brain</h1>
          <p className="text-sm text-slate-500 mt-1">
            Organize architectural decisions, reference vault links, and
            documentation.
          </p>
        </div>

        {projects.length > 0 && (
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm min-w-[200px]">
              <HiOutlineFolder className="w-5 h-5 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-sm font-semibold text-slate-700 outline-none w-full bg-transparent cursor-pointer"
              >
                {projects.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition-all shadow-md shadow-primary-900/10 active:scale-95"
            >
              <HiOutlinePlus className="w-4 h-4" />
              New Project
            </button>
          </div>
        )}
      </div>

      {projects.length === 0 ? (
        /* Empty State with Create Project Form */
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md mx-auto card text-center p-8 mt-12 border border-slate-100 shadow-sm"
        >
          <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-primary-600">
            <HiOutlineFolderOpen className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-2">
            Create Your First Project
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            Get started by initializing a project brain space. You can document
            goals, save bookmarks, and map project choices.
          </p>
          <form onSubmit={handleCreateProject} className="space-y-4 text-left">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Project Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. MindForge AI App"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Description
              </label>
              <textarea
                placeholder="What are the main objectives of this project?"
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
                rows={3}
                className="input-field text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-semibold text-sm py-2.5 rounded-xl transition-all shadow-md"
            >
              {submitting ? "Creating..." : "Initialize Project"}
            </button>
          </form>
        </motion.div>
      ) : (
        /* Two Column Panel: Left for Record Forms, Right for Timeline Search */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Record forms */}
          <div className="lg:col-span-5 space-y-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 rounded-2xl bg-gradient-to-r from-blue-900 to-indigo-950 border border-blue-500/20 shadow-lg text-white"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/20 border border-blue-500/30 rounded-xl flex items-center justify-center">
                  <HiOutlineLightningBolt className="w-5 h-5 text-yellow-300" />
                </div>
                <div>
                  <h4 className="text-md pb-1 font-bold">Document & Grow!</h4>
                  <p className="text-xs text-blue-200">
                    Earn dynamic XP rewards and unlock badges for documenting
                    architectural context:
                  </p>
                  <div className="flex gap-4 mt-1.5 text-xs font-semibold text-emerald-300">
                    <span>Decisions: +20 XP</span>
                    <span>Notes: +15 XP</span>
                    <span>Resources: +10 XP</span>
                  </div>
                </div>
              </div>
            </motion.div>

            <div className="card shadow-sm border border-slate-100 overflow-hidden">
              <div className="flex border-b border-slate-100 bg-slate-50/50">
                {[
                  { id: "decision", label: "Decision" },
                  { id: "resource", label: "Resource" },
                  { id: "note", label: "Note" },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`flex-1 text-center py-3.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                      activeTab === t.id
                        ? "border-primary-600 text-primary-700 bg-white"
                        : "border-transparent text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="p-6">
                {activeTab === "decision" && (
                  <form onSubmit={handleSaveDecision} className="space-y-4">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Decision Title
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Switched to Tailwind CSS"
                        value={decisionTitle}
                        onChange={(e) => setDecisionTitle(e.target.value)}
                        className="input-field text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Rationale / Reason
                      </label>
                      <textarea
                        required
                        placeholder="Why was this decision made and what did it solve?"
                        value={decisionReason}
                        onChange={(e) => setDecisionReason(e.target.value)}
                        rows={4}
                        className="input-field text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Date
                      </label>
                      <input
                        type="date"
                        required
                        value={decisionDate}
                        onChange={(e) => setDecisionDate(e.target.value)}
                        className="input-field text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full btn-primary text-sm font-semibold py-2.5"
                    >
                      {submitting ? "Saving..." : "Document Decision (+20 XP)"}
                    </button>
                  </form>
                )}

                {activeTab === "resource" && (
                  <form onSubmit={handleSaveResource} className="space-y-4">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Resource Title
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. React Hook Form Docs"
                        value={resourceTitle}
                        onChange={(e) => setResourceTitle(e.target.value)}
                        className="input-field text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Web URL Link
                      </label>
                      <input
                        type="url"
                        required
                        placeholder="e.g. https://react-hook-form.com"
                        value={resourceUrl}
                        onChange={(e) => setResourceUrl(e.target.value)}
                        className="input-field text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Resource Category
                      </label>
                      <select
                        value={resourceTag}
                        onChange={(e) => setResourceTag(e.target.value)}
                        className="input-field text-sm bg-white"
                      >
                        <option value="documentation">
                          Documentation Docs
                        </option>
                        <option value="repository">GitHub Repository</option>
                        <option value="tutorial">
                          Video Tutorial / Course
                        </option>
                        <option value="bookmark">General Bookmark</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Description (Optional)
                      </label>
                      <textarea
                        placeholder="Brief summary or why this reference is useful..."
                        value={resourceDesc}
                        onChange={(e) => setResourceDesc(e.target.value)}
                        rows={2}
                        className="input-field text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full btn-primary text-sm font-semibold py-2.5"
                    >
                      {submitting ? "Saving..." : "Vault Resource (+10 XP)"}
                    </button>
                  </form>
                )}

                {activeTab === "note" && (
                  <form onSubmit={handleSaveNote} className="space-y-4">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Note Title
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Firebase config guidelines"
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        className="input-field text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Content Notes
                      </label>
                      <textarea
                        required
                        placeholder="Write down any notes, instructions, bookmarks, or project context..."
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        rows={6}
                        className="input-field text-sm font-sans"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full btn-primary text-sm font-semibold py-2.5"
                    >
                      {submitting ? "Saving..." : "Document Note (+15 XP)"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Ask Project Brain AI Search & Timeline */}
          <div className="lg:col-span-7 space-y-6">
            {/* Ask Project Brain AI-style Search experience */}
            <form
              onSubmit={handleAskProjectBrain}
              className="flex gap-2 bg-white border border-slate-200 rounded-2xl p-2.5 shadow-sm"
            >
              <div className="flex items-center gap-2 flex-1 pl-2">
                <HiOutlineSparkles className="w-5 h-5 text-indigo-500 shrink-0 animate-pulse" />
                <input
                  type="text"
                  placeholder="Ask Project Brain... (e.g. 'Why did we choose Firebase?')"
                  value={askQuery}
                  onChange={(e) => {
                    setAskQuery(e.target.value);
                    if (!e.target.value.trim()) setAiAnswer(null);
                  }}
                  className="text-sm text-slate-700 outline-none w-full bg-transparent placeholder-slate-400"
                />
              </div>
              {askQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setAskQuery("");
                    setAiAnswer(null);
                  }}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600 px-2"
                >
                  Clear
                </button>
              )}
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2 px-4 rounded-xl shadow-sm transition-all whitespace-nowrap active:scale-95"
              >
                Ask Brain
              </button>
            </form>

            {/* AI Synthesized Answer Card if calculated */}
            <AnimatePresence>
              {aiAnswer && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="card p-5 bg-gradient-to-br from-indigo-50/70 to-purple-50/70 border border-indigo-100/80 shadow-md rounded-2xl relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-200/20 rounded-full blur-2xl" />
                  <h3 className="text-xs font-bold text-indigo-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <HiOutlineSparkles className="w-4 h-4 text-indigo-600" />
                    Project Brain Answer
                  </h3>
                  <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {aiAnswer.answer}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Timeline container */}
            <div className="card p-6 shadow-sm border border-slate-100 min-h-[480px]">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-base font-bold text-slate-800">
                  {aiAnswer ? "Relevant Matches" : "AI Memory Timeline"}
                </h3>
                {aiAnswer && (
                  <span className="text-2xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                    Sorted by relevance score
                  </span>
                )}
              </div>

              {itemsLoading ? (
                <div className="h-64 flex items-center justify-center">
                  <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : displayTimelineItems.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-center">
                  <span className="text-3xl mb-2">🔍</span>
                  <p className="text-sm font-semibold text-slate-500">
                    No memories found
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {askQuery
                      ? "Try asking a different question"
                      : "Document your first decision or resource to generate timeline!"}
                  </p>
                </div>
              ) : (
                <div className="max-h-[680px] overflow-y-auto pr-2 custom-scrollbar">
                  <div className="relative border-l-2 border-slate-100 ml-4 pl-6 space-y-8 py-2">
                    {displayTimelineItems.map((item, idx) => {
                      const dateText = item.createdAt?.seconds
                        ? new Date(
                            item.createdAt.seconds * 1000,
                          ).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : new Date().toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          });

                      const relevanceObj = aiAnswer
                        ? aiAnswer.matches.find((m) => m.item.id === item.id)
                        : null;
                      const relevancePct = relevanceObj
                        ? Math.min(99, Math.round(relevanceObj.score * 3))
                        : null;

                      return (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="relative"
                        >
                          {/* Node icon */}
                          <span className="absolute -left-[37px] top-0.5 bg-white border border-slate-200 w-7 h-7 rounded-full flex items-center justify-center shadow-sm">
                            {item.type === "decision" && (
                              <HiOutlineCheckCircle className="w-4 h-4 text-emerald-500" />
                            )}
                            {item.type === "resource" && (
                              <HiOutlineLink className="w-4 h-4 text-blue-500" />
                            )}
                            {item.type === "note" && (
                              <HiOutlineDocumentText className="w-4 h-4 text-indigo-500" />
                            )}
                          </span>

                          <div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1.5">
                              <h4 className="font-bold text-sm text-slate-800">
                                {item.title}
                              </h4>
                              <span
                                className={`badge text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full ${
                                  item.type === "decision"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                    : item.type === "resource"
                                      ? "bg-blue-50 text-blue-700 border border-blue-100"
                                      : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                                }`}
                              >
                                {item.type}
                              </span>

                              {item.edited && (
                                <span className="text-[9px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                                  edited
                                </span>
                              )}

                              {relevancePct && (
                                <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                  {relevancePct}% match
                                </span>
                              )}

                              <div className="text-[10px] text-slate-400 font-semibold ml-auto flex items-center gap-2">
                                <HiOutlineCalendar className="w-3.5 h-3.5" />
                                {dateText}

                                {/* Edit Timeline trigger */}
                                <button
                                  onClick={() => handleOpenEdit(item)}
                                  className="text-slate-400 hover:text-indigo-600 transition-colors p-1"
                                  title="Edit timeline entry"
                                >
                                  <HiOutlinePencil className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Decision Memory details */}
                            {item.type === "decision" && (
                              <div className="bg-slate-50/50 border border-slate-100 p-3 rounded-xl">
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                  Rationale
                                </p>
                                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                                  {item.reason}
                                </p>
                                {item.date && (
                                  <p className="text-[10px] text-slate-400 mt-2 font-medium">
                                    Decision date: {item.date}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Resource Vault details */}
                            {item.type === "resource" && (
                              <div className="bg-slate-50/50 border border-slate-100 p-3 rounded-xl space-y-2">
                                <div className="flex items-center gap-2">
                                  <HiOutlineGlobeAlt className="w-4 h-4 text-blue-400" />
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm font-semibold text-blue-600 hover:text-blue-800 break-all hover:underline"
                                  >
                                    {item.url}
                                  </a>
                                </div>
                                {item.description && (
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {item.description}
                                  </p>
                                )}
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                                    Vault Tag:
                                  </span>
                                  <span className="inline-block bg-slate-100 text-slate-600 text-[9px] font-bold px-2 py-0.5 rounded-md uppercase">
                                    {item.tag || "reference"}
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Notes details */}
                            {item.type === "note" && (
                              <div className="bg-slate-50/50 border border-slate-100 p-3 rounded-xl">
                                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                                  {item.content}
                                </p>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Timeline Item Modal Overlay */}
      {editingItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800">
                Edit {editingItem.type.replace(/^\w/, (c) => c.toUpperCase())}
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1"
              >
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateItem} className="space-y-4">
              <div>
                <label className="text-2xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              {/* Decision edit fields */}
              {editingItem.type === "decision" && (
                <>
                  <div>
                    <label className="text-2xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Rationale
                    </label>
                    <textarea
                      required
                      value={editReason}
                      onChange={(e) => setEditReason(e.target.value)}
                      rows={4}
                      className="input-field text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-2xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Decision Date
                    </label>
                    <input
                      type="date"
                      required
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="input-field text-sm"
                    />
                  </div>
                </>
              )}

              {/* Resource edit fields */}
              {editingItem.type === "resource" && (
                <>
                  <div>
                    <label className="text-2xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Web URL Link
                    </label>
                    <input
                      type="url"
                      required
                      value={editUrl}
                      onChange={(e) => setEditUrl(e.target.value)}
                      className="input-field text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-2xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Category tag
                    </label>
                    <select
                      value={editTag}
                      onChange={(e) => setEditTag(e.target.value)}
                      className="input-field text-sm bg-white"
                    >
                      <option value="documentation">Documentation Docs</option>
                      <option value="repository">GitHub Repository</option>
                      <option value="tutorial">Video Tutorial / Course</option>
                      <option value="bookmark">General Bookmark</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-2xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Description (Optional)
                    </label>
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      rows={2}
                      className="input-field text-sm"
                    />
                  </div>
                </>
              )}

              {/* Notes edit fields */}
              {editingItem.type === "note" && (
                <div>
                  <label className="text-2xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Note Content
                  </label>
                  <textarea
                    required
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={6}
                    className="input-field text-sm font-sans"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-all shadow-md active:scale-95"
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* New Project Creator Overlay Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100"
          >
            <h3 className="text-lg font-bold text-slate-800 mb-2">
              Create New Project
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Setup a new context workspace for project memory assets.
            </p>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="text-2xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MindForge AI App"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="text-2xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Description
                </label>
                <textarea
                  placeholder="Goals, stack, or general background info..."
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  rows={3}
                  className="input-field text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-all shadow-md"
                >
                  {submitting ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Browser Activity disclaimer */}
      <div className="mt-12 text-center text-xs text-slate-400 pb-8">
        Analytics are generated from tracked browser activity only.
      </div>
    </div>
  );
}
