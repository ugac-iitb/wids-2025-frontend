// Environment-aware configuration
const isDev = process.env.NODE_ENV === "development";

// Set DEBUG to false for production by default, or override via NEXT_PUBLIC_DEBUG
const DEBUG = process.env.NEXT_PUBLIC_DEBUG !== undefined
    ? process.env.NEXT_PUBLIC_DEBUG === "true"
    : isDev;

// Development Configuration
const debug_clientID = process.env.NEXT_PUBLIC_CLIENT_ID || "iITLsMzyjKtk7X1bvPiYfeeijXYWk4ELRVMQbyAq";
const debug_redirectURI = process.env.NEXT_PUBLIC_REDIRECT_URI || "http://localhost:3000/WiDS/process-login/";
const debug_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/apis-wids2025";

// Production Configuration
const prod_API_URL = process.env.NEXT_PUBLIC_API_URL || "https://ugac.gymkhana.iitb.ac.in/apis-wids2025";
const prod_clientID = process.env.NEXT_PUBLIC_CLIENT_ID || "4txgVb4MLcFKKtb2kt0ZkpqO7SNEBUMg38vFjzHg";
const prod_redirectURI = process.env.NEXT_PUBLIC_REDIRECT_URI || "https://ugac.gymkhana.iitb.ac.in/WiDS/process-login/";

// Phase & Feature Flags
// Supported Phases:
//   - "mentor_registration" : Mentor registrations open
//   - "postmentorbreak"     : Mentor registrations closed, mentee prep
//   - "mentee_registration" / "mentee_registeration" : Mentee registrations open
//   - "mentor_SOP_ranking"  : Mentors view & rank student SOPs
//   - "final_alloc"         : Final project allocations released
const PHASE = (
    process.env.NEXT_PUBLIC_PHASE ||
    process.env.PHASE ||
    "mentee_registeration"
).toLowerCase().trim();

const envMentorReg = (
    process.env.NEXT_PUBLIC_MENTOR_REGISTRATION ||
    process.env.NEXT_PUBLIC_MENTOR_REGISTERATION ||
    process.env.mentor_registration ||
    process.env.mentor_registeration
);

const MENTOR_REGISTRATION_OPEN = envMentorReg !== undefined
    ? (String(envMentorReg).toLowerCase() === "true" || String(envMentorReg) === "1" || String(envMentorReg) === "yes")
    : (PHASE === "mentor_registration");

const envMenteeReg = (
    process.env.NEXT_PUBLIC_MENTEE_REGISTRATION ||
    process.env.NEXT_PUBLIC_MENTEE_REGISTERATION ||
    process.env.mentee_registration ||
    process.env.mentee_registeration
);

const MENTEE_REGISTRATION_OPEN = envMenteeReg !== undefined
    ? (String(envMenteeReg).toLowerCase() === "true" || String(envMenteeReg) === "1" || String(envMenteeReg) === "yes")
    : (PHASE === "mentee_registration" || PHASE === "mentee_registeration");

const envSopRanking = (
    process.env.NEXT_PUBLIC_MENTOR_SOP_RANKING ||
    process.env.MENTOR_SOP_RANKING
);

const MENTOR_SOP_RANKING = envSopRanking !== undefined
    ? ["true", "1", "yes"].includes(String(envSopRanking).toLowerCase())
    : (PHASE === "mentor_sop_ranking");

const FINAL_ALLOC = PHASE === "final_alloc";

exports.DEBUG = DEBUG;
exports.API_URL = DEBUG ? debug_API_URL : prod_API_URL;
exports.clientID = DEBUG ? debug_clientID : prod_clientID;
exports.redirectURI = DEBUG ? debug_redirectURI : prod_redirectURI;
exports.PHASE = PHASE;
exports.MENTOR_REGISTRATION_OPEN = MENTOR_REGISTRATION_OPEN;
exports.MENTEE_REGISTRATION_OPEN = MENTEE_REGISTRATION_OPEN;
exports.MENTOR_SOP_RANKING = MENTOR_SOP_RANKING;
exports.FINAL_ALLOC = FINAL_ALLOC;
