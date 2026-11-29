export interface ProjectSimConfig {
  scenarioId: string;
  strategyId: string;
  seed: number;
  updatedAt: string;
}

export interface SavedScenarioTemplate {
  id: string;
  name: string;
  description: string;
  initialStock: number;
  events: Array<{ device_id: string; operation_id: string; delta: number; scheduled_time: number }>;
  savedAt: string;
}

const KEYS = {
  LAST_PROJECT: 'syncsentry_last_project_id',
  RECENT_PROJECTS: 'syncsentry_recent_projects',
  SIM_CONFIG_MAP: 'syncsentry_project_sim_config',
  SCENARIO_TEMPLATES: 'syncsentry_saved_scenario_templates',
  CUSTOM_SCENARIO_DRAFT: 'syncsentry_custom_scenario_draft',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export const preferences = {
  getLastProjectId(): string | null {
    return localStorage.getItem(KEYS.LAST_PROJECT);
  },

  setLastProjectId(projectId: string | null): void {
    if (projectId) {
      localStorage.setItem(KEYS.LAST_PROJECT, projectId);
      const recent = preferences.getRecentProjectIds().filter((id) => id !== projectId);
      writeJson(KEYS.RECENT_PROJECTS, [projectId, ...recent].slice(0, 6));
    } else {
      localStorage.removeItem(KEYS.LAST_PROJECT);
    }
  },

  getRecentProjectIds(): string[] {
    return readJson<string[]>(KEYS.RECENT_PROJECTS, []);
  },

  getProjectSimConfig(projectId: string): ProjectSimConfig | null {
    const map = readJson<Record<string, ProjectSimConfig>>(KEYS.SIM_CONFIG_MAP, {});
    return map[projectId] || null;
  },

  setProjectSimConfig(projectId: string, config: Omit<ProjectSimConfig, 'updatedAt'>): void {
    const map = readJson<Record<string, ProjectSimConfig>>(KEYS.SIM_CONFIG_MAP, {});
    map[projectId] = { ...config, updatedAt: new Date().toISOString() };
    writeJson(KEYS.SIM_CONFIG_MAP, map);
  },

  getSavedTemplates(): SavedScenarioTemplate[] {
    return readJson<SavedScenarioTemplate[]>(KEYS.SCENARIO_TEMPLATES, []);
  },

  saveTemplate(tpl: Omit<SavedScenarioTemplate, 'id' | 'savedAt'>): SavedScenarioTemplate {
    const list = preferences.getSavedTemplates();
    const item: SavedScenarioTemplate = {
      ...tpl,
      id: `tpl_${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    writeJson(KEYS.SCENARIO_TEMPLATES, [item, ...list].slice(0, 12));
    return item;
  },

  deleteTemplate(id: string): void {
    const list = preferences.getSavedTemplates().filter((t) => t.id !== id);
    writeJson(KEYS.SCENARIO_TEMPLATES, list);
  },

  getCustomScenarioDraft(): {
    name: string;
    stock: number;
    events: Array<{ device_id: string; operation_id: string; delta: number; scheduled_time: number }>;
  } | null {
    return readJson(KEYS.CUSTOM_SCENARIO_DRAFT, null);
  },

  saveCustomScenarioDraft(draft: {
    name: string;
    stock: number;
    events: Array<{ device_id: string; operation_id: string; delta: number; scheduled_time: number }>;
  }): void {
    writeJson(KEYS.CUSTOM_SCENARIO_DRAFT, draft);
  },
};
