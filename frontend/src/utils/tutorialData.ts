export interface TutorialModule {
  id: string;
  number: number;
  title: string;
  category: string;
  estimatedMinutes: number;
  whatItDoes: string;
  whyUseful: string;
  stepByStep: Array<{
    actionTitle: string;
    instructions: string;
    whatToClick: string;
    expectedResult: string;
    highlightTarget?: string; // CSS selector or data attribute
  }>;
  commonMistakes: string[];
  recoveryInstructions: string;
  relatedTab: string;
}

export const TUTORIAL_MODULES: TutorialModule[] = [
  {
    id: 'getting-started',
    number: 1,
    title: 'Getting Started with SyncSentry',
    category: 'FOUNDATION',
    estimatedMinutes: 3,
    whatItDoes: 'Introduces deterministic offline synchronization testing and why silent data loss occurs in distributed edge devices.',
    whyUseful: 'Prevents corrupted inventory, duplicate transactions, and phantom records before code reaches production.',
    stepByStep: [
      {
        actionTitle: 'Review the Guided Workflow',
        instructions: 'Look at the horizontal workflow stepper at the top of the workspace. It tracks your 7 operational stages from setup to reports.',
        whatToClick: 'Click on any stage in the stepper to preview that stage.',
        expectedResult: 'The active tab updates and reflects the corresponding engineering phase.'
      },
      {
        actionTitle: 'Check System Connectivity',
        instructions: 'Verify the engine status indicator in the top right or bottom of the sidebar.',
        whatToClick: 'Hover over the ENGINE ONLINE badge.',
        expectedResult: 'Shows database mode (sqlite) and API engine version 3.1.'
      }
    ],
    commonMistakes: ['Assuming local network connectivity tests replicate real offline concurrency bugs.'],
    recoveryInstructions: 'If you ever feel lost, return to Home (Dashboard) using the left sidebar.',
    relatedTab: 'dashboard'
  },
  {
    id: 'projects-setup',
    number: 2,
    title: 'Creating and Importing a Project',
    category: 'WORKSPACE',
    estimatedMinutes: 4,
    whatItDoes: 'Sets up an isolated workspace for your application codebase, schema definitions, and simulated device states.',
    whyUseful: 'Keeps invariants, conflict scenarios, and simulation logs cleanly separated per application.',
    stepByStep: [
      {
        actionTitle: 'Navigate to Projects',
        instructions: 'Open the Projects workspace from the sidebar.',
        whatToClick: 'Click "Projects" in the left navigation.',
        expectedResult: 'The Projects page opens with your project directory.'
      },
      {
        actionTitle: 'Create or Select Project',
        instructions: 'Click "New Project" to register a name and description, or select the pre-built Offline Inventory Manager.',
        whatToClick: 'Click "Create Project" or click an existing project card.',
        expectedResult: 'The project becomes the active workspace context.'
      }
    ],
    commonMistakes: ['Not setting an active project before trying to run code analysis or scenarios.'],
    recoveryInstructions: 'Select a project from the top header dropdown or Projects page at any time.',
    relatedTab: 'projects'
  },
  {
    id: 'code-analysis',
    number: 3,
    title: 'Understanding Code Analysis',
    category: 'WORKSPACE',
    estimatedMinutes: 4,
    whatItDoes: 'Scans source files using AST and heuristic parsers to detect shared state mutations without concurrency guards.',
    whyUseful: 'Reveals dangerous unguarded balance subtractions, uncommitted writes, and missing version vectors automatically.',
    stepByStep: [
      {
        actionTitle: 'Open Code Analysis',
        instructions: 'Switch to Code Analysis in the WORKSPACE section.',
        whatToClick: 'Click "Code Analysis" in the sidebar.',
        expectedResult: 'Analysis results and source file mutation breakdown are displayed.'
      },
      {
        actionTitle: 'Trigger Static Analysis Run',
        instructions: 'Run static analysis against the registered source files.',
        whatToClick: 'Click "Run Static Analysis".',
        expectedResult: 'Findings list shows detected state mutations with confidence ratings.'
      }
    ],
    commonMistakes: ['Ignoring heuristic findings with confidence > 0.9.'],
    recoveryInstructions: 'Re-run analysis after modifying source files to refresh AST evidence.',
    relatedTab: 'analysis'
  },
  {
    id: 'business-invariants',
    number: 4,
    title: 'Understanding Business Invariants',
    category: 'WORKSPACE',
    estimatedMinutes: 5,
    whatItDoes: 'Defines the non-negotiable rules that application state must satisfy at all times (e.g. stock >= 0).',
    whyUseful: 'Traditional unit tests check single devices; invariants catch multi-device merge anomalies regardless of device timing.',
    stepByStep: [
      {
        actionTitle: 'Open Business Invariants',
        instructions: 'Go to Business Invariants to view active rules.',
        whatToClick: 'Click "Business Invariants" in the sidebar.',
        expectedResult: 'Lists approved rules, suggested rules, and severity levels.'
      },
      {
        actionTitle: 'Approve or Add Invariant',
        instructions: 'Review any suggested rules found during code analysis and approve them.',
        whatToClick: 'Click "Approve" on suggested rules, or click "Add Rule".',
        expectedResult: 'Rule status transitions to APPROVED and becomes an active simulation guard.'
      }
    ],
    commonMistakes: ['Allowing suggested rules to remain unapproved before running simulations.'],
    recoveryInstructions: 'You can edit, reject, or re-add rules at any time without losing simulation history.',
    relatedTab: 'rules'
  },
  {
    id: 'creating-scenarios',
    number: 5,
    title: 'Creating Synchronization Scenarios',
    category: 'SIMULATION',
    estimatedMinutes: 4,
    whatItDoes: 'Models initial authoritative state (e.g. Product P101 with stock 10) and simultaneous device actions.',
    whyUseful: 'Reproduces edge cases that happen once every 10,000 transactions in production deterministically.',
    stepByStep: [
      {
        actionTitle: 'Open Scenario Generator',
        instructions: 'Navigate to Scenario Generator in the SIMULATION menu.',
        whatToClick: 'Click "Scenario Generator".',
        expectedResult: 'Scenario templates and custom scenario builders appear.'
      },
      {
        actionTitle: 'Generate Concurrent Conflict',
        instructions: 'Select the Concurrent Sales Conflict template with initial stock 10, Sale A 7, and Sale B 5.',
        whatToClick: 'Click "Generate Conflict Scenario".',
        expectedResult: 'A new scenario is generated with 2 devices and scheduled delta operations.'
      }
    ],
    commonMistakes: ['Setting sales values smaller than initial stock, which will not trigger a conflict.'],
    recoveryInstructions: 'Use "Duplicate Scenario" to tweak initial values without retyping device topology.',
    relatedTab: 'scenarios'
  },
  {
    id: 'configuring-devices',
    number: 6,
    title: 'Configuring Multiple Devices',
    category: 'SIMULATION',
    estimatedMinutes: 4,
    whatItDoes: 'Defines device names (Device A, Device B), local offline storage caches, and connection schedules.',
    whyUseful: 'Simulates mobile POS terminals, offline delivery drivers, or field tablets operating with no internet.',
    stepByStep: [
      {
        actionTitle: 'Review Device Topologies',
        instructions: 'In the Scenario Generator, switch to Custom Scenario Builder.',
        whatToClick: 'Click the "Custom Builder" tab.',
        expectedResult: 'Device assignment inputs and operation schedules are displayed.'
      },
      {
        actionTitle: 'Configure Event Delays',
        instructions: 'Assign logical delivery times to simulate network latency differences.',
        whatToClick: 'Edit scheduled_time in the events table.',
        expectedResult: 'Events are ordered deterministically by delivery time.'
      }
    ],
    commonMistakes: ['Assuming simultaneous events arrive in alphabetical device order.'],
    recoveryInstructions: 'SyncSentry uses deterministic PRNG seeds to resolve exact arrival interleavings.',
    relatedTab: 'scenarios'
  },
  {
    id: 'first-simulation',
    number: 7,
    title: 'Running Your First Simulation',
    category: 'SIMULATION',
    estimatedMinutes: 4,
    whatItDoes: 'Executes the selected scenario through a specific synchronization strategy (Naive LWW, Unsafe Additive, Validated Transactional, or Idempotent Ledger).',
    whyUseful: 'Instantly exposes whether your sync strategy causes lost updates or invariant violations.',
    stepByStep: [
      {
        actionTitle: 'Open Simulation Workspace',
        instructions: 'Go to Simulation Workspace from the sidebar.',
        whatToClick: 'Click "Simulation Workspace".',
        expectedResult: 'Configuration, Strategy selection, and Pipeline Visualizer load.'
      },
      {
        actionTitle: 'Select Strategy and Run',
        instructions: 'Choose "Unsafe Additive Merge" to see negative stock, then click Run Simulation.',
        whatToClick: 'Select strategy and click "Run Simulation".',
        expectedResult: 'Simulation runs in milliseconds; final state and violation badges appear.'
      }
    ],
    commonMistakes: ['Running without choosing the scenario you just created.'],
    recoveryInstructions: 'Check the "Choose Scenario" dropdown at the top of the configuration section.',
    relatedTab: 'simulations'
  },
  {
    id: 'event-lifecycles',
    number: 8,
    title: 'Understanding Event Lifecycles',
    category: 'SIMULATION',
    estimatedMinutes: 4,
    whatItDoes: 'Tracks every operation from PENDING_SUBMISSION → SENT_OVER_WIRE → RECEIVED_BY_SERVER → VALIDATED → COMMITTED or REJECTED.',
    whyUseful: 'Guarantees state transitions follow strict distributed systems lifecycle invariants.',
    stepByStep: [
      {
        actionTitle: 'Inspect Step Trace',
        instructions: 'In the Simulation Workspace, expand the "Step-by-Step Event Trace" section.',
        whatToClick: 'Click "Inspect Detailed Logs".',
        expectedResult: 'Every step displays timestamp, device ID, operation ID, and action.'
      },
      {
        actionTitle: 'Filter Events',
        instructions: 'Filter by Accepted or Rejected to inspect transaction outcomes.',
        whatToClick: 'Click "ACCEPTED" or "REJECTED" filter pills.',
        expectedResult: 'Trace filters dynamically in real time.'
      }
    ],
    commonMistakes: ['Confusing a rejected operation with a failed simulation.'],
    recoveryInstructions: 'In Validated Transactional sync, rejecting conflicting operations is the correct behavior.',
    relatedTab: 'simulations'
  },
  {
    id: 'simulation-results',
    number: 9,
    title: 'Understanding Simulation Results',
    category: 'SIMULATION',
    estimatedMinutes: 3,
    whatItDoes: 'Summarizes final authoritative state, accepted operations count, rejected count, and invariant violations.',
    whyUseful: 'Gives software engineers an immediate pass/fail verdict with mathematical certainty.',
    stepByStep: [
      {
        actionTitle: 'Review Result Banner',
        instructions: 'Notice the top results card in the Simulation Workspace.',
        whatToClick: 'Inspect the status badge (Green for Clean, Red for Failure).',
        expectedResult: 'Shows final stock and plain-English explanation of rule compliance.'
      }
    ],
    commonMistakes: ['Overlooking subtle lost updates where stock remains positive but earlier sales disappeared.'],
    recoveryInstructions: 'Use the "Compare All 4 Strategies" button to cross-compare final stock outcomes.',
    relatedTab: 'simulations'
  },
  {
    id: 'investigating-failures',
    number: 10,
    title: 'Investigating Synchronization Failures',
    category: 'INVESTIGATION',
    estimatedMinutes: 5,
    whatItDoes: 'Breaks down invariant violations into a 7-question forensic diagnosis.',
    whyUseful: 'Tells developers exactly what happened, why it happened, and which specific operation caused it without manual log grepping.',
    stepByStep: [
      {
        actionTitle: 'Navigate to Failure Investigation',
        instructions: 'Open Failure Investigation from the sidebar.',
        whatToClick: 'Click "Failure Investigation".',
        expectedResult: 'List of recorded failure incidents and 7-question breakdown appear.'
      },
      {
        actionTitle: 'Read the 7 Diagnostics',
        instructions: 'Read sections 1 through 7 covering what happened, why, the culprit event, rule broken, expected vs actual.',
        whatToClick: 'Review the diagnosis grid.',
        expectedResult: 'Clear understanding of the race condition.'
      }
    ],
    commonMistakes: ['Attempting to patch client code without knowing which sync strategy is responsible.'],
    recoveryInstructions: 'Click "Test Fix (Validated Transactional)" to verify whether switching strategies fixes the problem.',
    relatedTab: 'investigation'
  },
  {
    id: 'replaying-exact-failure',
    number: 11,
    title: 'Replaying an Exact Failure',
    category: 'INVESTIGATION',
    estimatedMinutes: 3,
    whatItDoes: 'Re-runs a historical simulation with the exact same PRNG seed and event schedule to achieve bit-identical reproduction.',
    whyUseful: 'Eliminates "cannot reproduce on my machine" bugs forever.',
    stepByStep: [
      {
        actionTitle: 'Click Replay Exact Failure',
        instructions: 'From Failure Investigation or the dashboard, click Replay.',
        whatToClick: 'Click "REPLAY EXACT FAILURE" or "Run Again".',
        expectedResult: 'The engine re-executes the simulation and produces matching outputs and violation states.'
      }
    ],
    commonMistakes: ['Changing the PRNG seed when trying to reproduce an exact race condition.'],
    recoveryInstructions: 'Deterministic replay preserves the original seed automatically.',
    relatedTab: 'investigation'
  },
  {
    id: 'comparing-runs',
    number: 12,
    title: 'Comparing Simulation Runs',
    category: 'INVESTIGATION',
    estimatedMinutes: 4,
    whatItDoes: 'Presents side-by-side differential analysis of two or more simulation runs.',
    whyUseful: 'Proves to leadership and QA that a strategy change resolved anomalies without side effects.',
    stepByStep: [
      {
        actionTitle: 'Open Consistency & Replay',
        instructions: 'Navigate to Consistency & Replay in the INVESTIGATION menu.',
        whatToClick: 'Click "Consistency & Replay".',
        expectedResult: 'Differential comparison matrix and seed replay controls appear.'
      },
      {
        actionTitle: 'Select Baseline & Target Runs',
        instructions: 'Choose Run A (e.g. Unsafe Additive) and Run B (Validated Transactional).',
        whatToClick: 'Select runs from dropdowns.',
        expectedResult: 'State diff highlights differences in final stock and violation counts.'
      }
    ],
    commonMistakes: ['Comparing runs with different initial scenarios instead of comparing strategies on the same scenario.'],
    recoveryInstructions: 'Run the Strategy Matrix in Simulation Workspace to create comparable runs under one seed.',
    relatedTab: 'consistency'
  },
  {
    id: 'generating-reports',
    number: 13,
    title: 'Generating and Exporting Reports',
    category: 'INVESTIGATION',
    estimatedMinutes: 3,
    whatItDoes: 'Generates reproducible audit reports with full event traces, initial states, invariants, and final outcomes.',
    whyUseful: 'Provides compliance and audit artifacts in structured JSON and readable markdown.',
    stepByStep: [
      {
        actionTitle: 'Open Reports',
        instructions: 'Navigate to Reports in the INVESTIGATION menu.',
        whatToClick: 'Click "Reports".',
        expectedResult: 'List of generated reports with audit metadata appears.'
      },
      {
        actionTitle: 'Export Audit Report',
        instructions: 'Click on a report to view details and export JSON.',
        whatToClick: 'Click "Export JSON".',
        expectedResult: 'Downloads reproducible audit artifact file.'
      }
    ],
    commonMistakes: ['Deleting projects before saving audit reports.'],
    recoveryInstructions: 'Export reports as JSON to store them in your version control repository.',
    relatedTab: 'reports'
  },
  {
    id: 'settings-management',
    number: 14,
    title: 'Managing Projects and Settings',
    category: 'SYSTEM',
    estimatedMinutes: 2,
    whatItDoes: 'Configures default PRNG seeds, persistence options, and database connectivity parameters.',
    whyUseful: 'Ensures your entire engineering team shares the same deterministic simulation baseline.',
    stepByStep: [
      {
        actionTitle: 'Open Settings',
        instructions: 'Click Settings at the bottom of the sidebar.',
        whatToClick: 'Click "Settings".',
        expectedResult: 'Default PRNG seed and system configuration appear.'
      },
      {
        actionTitle: 'Change Default Seed',
        instructions: 'Update the default seed (e.g. 42) and save.',
        whatToClick: 'Edit seed and click Save.',
        expectedResult: 'New simulations default to your chosen seed.'
      }
    ],
    commonMistakes: ['Using non-numeric seed values.'],
    recoveryInstructions: 'Seed defaults to 42 if cleared.',
    relatedTab: 'settings'
  }
];

export interface TourStep {
  id: string;
  title: string;
  content: string;
  tab: string;
  targetSelector?: string;
  placement: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

export const INTERACTIVE_TOUR_STEPS: TourStep[] = [
  {
    id: 'tour-welcome',
    title: 'Welcome to SyncSentry',
    content: 'SyncSentry is a deterministic offline synchronization testing platform. It makes silent distributed bugs reproducible before users encounter them.',
    tab: 'dashboard',
    placement: 'center'
  },
  {
    id: 'tour-projects',
    title: '1. Projects Management',
    content: 'Projects organize your codebases, schemas, and simulated devices. You can import real Python projects or use the built-in Offline Inventory Benchmark.',
    tab: 'projects',
    placement: 'right'
  },
  {
    id: 'tour-analysis',
    title: '2. Code Analysis',
    content: 'Static analysis scans your application code to find unguarded state mutations, missing version vectors, and concurrency risks automatically.',
    tab: 'analysis',
    placement: 'right'
  },
  {
    id: 'tour-rules',
    title: '3. Business Invariants',
    content: 'Define the invariants that must never be violated—such as non-negative inventory (stock >= 0) or balance consistency.',
    tab: 'rules',
    placement: 'right'
  },
  {
    id: 'tour-scenarios',
    title: '4. Scenario Creation',
    content: 'Model concurrent offline operations across multiple devices with realistic network delivery schedules and latencies.',
    tab: 'scenarios',
    placement: 'right'
  },
  {
    id: 'tour-simulation',
    title: '5. Simulation Workspace',
    content: 'Run deterministic simulations using different sync strategies (Naive LWW, Unsafe Additive, Validated Transactional, or Idempotent Ledger).',
    tab: 'simulations',
    placement: 'bottom'
  },
  {
    id: 'tour-investigation',
    title: '6. Failure Investigation',
    content: 'When an invariant fails, get a plain-English 7-question breakdown explaining exactly what happened, why, and how to verify the fix.',
    tab: 'investigation',
    placement: 'bottom'
  },
  {
    id: 'tour-reports',
    title: '7. Reports & Forensics',
    content: 'Review simulation audit summaries, compare conflicting strategies side-by-side, and export reproducible JSON reports.',
    tab: 'reports',
    placement: 'bottom'
  }
];

const TUTORIAL_COMPLETED_KEY = 'syncsentry_tutorials_completed';
const TOUR_COMPLETED_KEY = 'syncsentry_tour_completed';
const TUTORIAL_ENABLED_KEY = 'syncsentry_tutorial_enabled';

export const tutorialStore = {
  isTutorialEnabled(): boolean {
    const val = localStorage.getItem(TUTORIAL_ENABLED_KEY);
    return val === null ? true : val === 'true';
  },
  setTutorialEnabled(enabled: boolean) {
    localStorage.setItem(TUTORIAL_ENABLED_KEY, enabled ? 'true' : 'false');
  },
  getCompletedModuleIds(): string[] {
    try {
      const data = localStorage.getItem(TUTORIAL_COMPLETED_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },
  isModuleCompleted(id: string): boolean {
    return this.getCompletedModuleIds().includes(id);
  },
  markModuleCompleted(id: string) {
    const list = this.getCompletedModuleIds();
    if (!list.includes(id)) {
      list.push(id);
      localStorage.setItem(TUTORIAL_COMPLETED_KEY, JSON.stringify(list));
    }
  },
  resetModuleProgress() {
    localStorage.removeItem(TUTORIAL_COMPLETED_KEY);
  },
  isTourCompleted(): boolean {
    return localStorage.getItem(TOUR_COMPLETED_KEY) === 'true';
  },
  markTourCompleted() {
    localStorage.setItem(TOUR_COMPLETED_KEY, 'true');
  },
  resetTour() {
    localStorage.removeItem(TOUR_COMPLETED_KEY);
  }
};
