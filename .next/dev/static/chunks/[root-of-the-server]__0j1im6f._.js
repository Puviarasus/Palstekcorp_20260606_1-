(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[turbopack]/browser/dev/hmr-client/hmr-client.ts [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/// <reference path="../../../shared/runtime/runtime-types.d.ts" />
/// <reference path="../../../shared/runtime/dev-globals.d.ts" />
/// <reference path="../../../shared/runtime/dev-protocol.d.ts" />
/// <reference path="../../../shared/runtime/dev-extensions.ts" />
__turbopack_context__.s([
    "connect",
    ()=>connect,
    "setHooks",
    ()=>setHooks,
    "subscribeToUpdate",
    ()=>subscribeToUpdate
]);
function connect({ addMessageListener, sendMessage, onUpdateError = console.error }) {
    addMessageListener((msg)=>{
        switch(msg.type){
            case 'turbopack-connected':
                handleSocketConnected(sendMessage);
                break;
            default:
                try {
                    if (Array.isArray(msg.data)) {
                        for(let i = 0; i < msg.data.length; i++){
                            handleSocketMessage(msg.data[i]);
                        }
                    } else {
                        handleSocketMessage(msg.data);
                    }
                    applyAggregatedUpdates();
                } catch (e) {
                    console.warn('[Fast Refresh] performing full reload\n\n' + "Fast Refresh will perform a full reload when you edit a file that's imported by modules outside of the React rendering tree.\n" + 'You might have a file which exports a React component but also exports a value that is imported by a non-React component file.\n' + 'Consider migrating the non-React component export to a separate file and importing it into both files.\n\n' + 'It is also possible the parent component of the component you edited is a class component, which disables Fast Refresh.\n' + 'Fast Refresh requires at least one parent function component in your React tree.');
                    onUpdateError(e);
                    location.reload();
                }
                break;
        }
    });
    const queued = globalThis.TURBOPACK_CHUNK_UPDATE_LISTENERS;
    if (queued != null && !Array.isArray(queued)) {
        throw new Error('A separate HMR handler was already registered');
    }
    globalThis.TURBOPACK_CHUNK_UPDATE_LISTENERS = {
        push: ([chunkPath, callback])=>{
            subscribeToChunkUpdate(chunkPath, sendMessage, callback);
        }
    };
    if (Array.isArray(queued)) {
        for (const [chunkPath, callback] of queued){
            subscribeToChunkUpdate(chunkPath, sendMessage, callback);
        }
    }
}
const updateCallbackSets = new Map();
function sendJSON(sendMessage, message) {
    sendMessage(JSON.stringify(message));
}
function resourceKey(resource) {
    return JSON.stringify({
        path: resource.path,
        headers: resource.headers || null
    });
}
function subscribeToUpdates(sendMessage, resource) {
    sendJSON(sendMessage, {
        type: 'turbopack-subscribe',
        ...resource
    });
    return ()=>{
        sendJSON(sendMessage, {
            type: 'turbopack-unsubscribe',
            ...resource
        });
    };
}
function handleSocketConnected(sendMessage) {
    for (const key of updateCallbackSets.keys()){
        subscribeToUpdates(sendMessage, JSON.parse(key));
    }
}
// we aggregate all pending updates until the issues are resolved
const chunkListsWithPendingUpdates = new Map();
function aggregateUpdates(msg) {
    const key = resourceKey(msg.resource);
    let aggregated = chunkListsWithPendingUpdates.get(key);
    if (aggregated) {
        aggregated.instruction = mergeChunkListUpdates(aggregated.instruction, msg.instruction);
    } else {
        chunkListsWithPendingUpdates.set(key, msg);
    }
}
function applyAggregatedUpdates() {
    if (chunkListsWithPendingUpdates.size === 0) return;
    hooks.beforeRefresh();
    for (const msg of chunkListsWithPendingUpdates.values()){
        triggerUpdate(msg);
    }
    chunkListsWithPendingUpdates.clear();
    finalizeUpdate();
}
function mergeChunkListUpdates(updateA, updateB) {
    let chunks;
    if (updateA.chunks != null) {
        if (updateB.chunks == null) {
            chunks = updateA.chunks;
        } else {
            chunks = mergeChunkListChunks(updateA.chunks, updateB.chunks);
        }
    } else if (updateB.chunks != null) {
        chunks = updateB.chunks;
    }
    let merged;
    if (updateA.merged != null) {
        if (updateB.merged == null) {
            merged = updateA.merged;
        } else {
            // Since `merged` is an array of updates, we need to merge them all into
            // one, consistent update.
            // Since there can only be `EcmascriptMergeUpdates` in the array, there is
            // no need to key on the `type` field.
            let update = updateA.merged[0];
            for(let i = 1; i < updateA.merged.length; i++){
                update = mergeChunkListEcmascriptMergedUpdates(update, updateA.merged[i]);
            }
            for(let i = 0; i < updateB.merged.length; i++){
                update = mergeChunkListEcmascriptMergedUpdates(update, updateB.merged[i]);
            }
            merged = [
                update
            ];
        }
    } else if (updateB.merged != null) {
        merged = updateB.merged;
    }
    return {
        type: 'ChunkListUpdate',
        chunks,
        merged
    };
}
function mergeChunkListChunks(chunksA, chunksB) {
    const chunks = {};
    for (const [chunkPath, chunkUpdateA] of Object.entries(chunksA)){
        const chunkUpdateB = chunksB[chunkPath];
        if (chunkUpdateB != null) {
            const mergedUpdate = mergeChunkUpdates(chunkUpdateA, chunkUpdateB);
            if (mergedUpdate != null) {
                chunks[chunkPath] = mergedUpdate;
            }
        } else {
            chunks[chunkPath] = chunkUpdateA;
        }
    }
    for (const [chunkPath, chunkUpdateB] of Object.entries(chunksB)){
        if (chunks[chunkPath] == null) {
            chunks[chunkPath] = chunkUpdateB;
        }
    }
    return chunks;
}
function mergeChunkUpdates(updateA, updateB) {
    if (updateA.type === 'added' && updateB.type === 'deleted' || updateA.type === 'deleted' && updateB.type === 'added') {
        return undefined;
    }
    if (updateB.type === 'total') {
        // A total update replaces the entire chunk, so it supersedes any prior update.
        return updateB;
    }
    if (updateA.type === 'partial') {
        invariant(updateA.instruction, 'Partial updates are unsupported');
    }
    if (updateB.type === 'partial') {
        invariant(updateB.instruction, 'Partial updates are unsupported');
    }
    return undefined;
}
function mergeChunkListEcmascriptMergedUpdates(mergedA, mergedB) {
    const entries = mergeEcmascriptChunkEntries(mergedA.entries, mergedB.entries);
    const chunks = mergeEcmascriptChunksUpdates(mergedA.chunks, mergedB.chunks);
    return {
        type: 'EcmascriptMergedUpdate',
        entries,
        chunks
    };
}
function mergeEcmascriptChunkEntries(entriesA, entriesB) {
    return {
        ...entriesA,
        ...entriesB
    };
}
function mergeEcmascriptChunksUpdates(chunksA, chunksB) {
    if (chunksA == null) {
        return chunksB;
    }
    if (chunksB == null) {
        return chunksA;
    }
    const chunks = {};
    for (const [chunkPath, chunkUpdateA] of Object.entries(chunksA)){
        const chunkUpdateB = chunksB[chunkPath];
        if (chunkUpdateB != null) {
            const mergedUpdate = mergeEcmascriptChunkUpdates(chunkUpdateA, chunkUpdateB);
            if (mergedUpdate != null) {
                chunks[chunkPath] = mergedUpdate;
            }
        } else {
            chunks[chunkPath] = chunkUpdateA;
        }
    }
    for (const [chunkPath, chunkUpdateB] of Object.entries(chunksB)){
        if (chunks[chunkPath] == null) {
            chunks[chunkPath] = chunkUpdateB;
        }
    }
    if (Object.keys(chunks).length === 0) {
        return undefined;
    }
    return chunks;
}
function mergeEcmascriptChunkUpdates(updateA, updateB) {
    if (updateA.type === 'added' && updateB.type === 'deleted') {
        // These two completely cancel each other out.
        return undefined;
    }
    if (updateA.type === 'deleted' && updateB.type === 'added') {
        const added = [];
        const deleted = [];
        const deletedModules = new Set(updateA.modules ?? []);
        const addedModules = new Set(updateB.modules ?? []);
        for (const moduleId of addedModules){
            if (!deletedModules.has(moduleId)) {
                added.push(moduleId);
            }
        }
        for (const moduleId of deletedModules){
            if (!addedModules.has(moduleId)) {
                deleted.push(moduleId);
            }
        }
        if (added.length === 0 && deleted.length === 0) {
            return undefined;
        }
        return {
            type: 'partial',
            added,
            deleted
        };
    }
    if (updateA.type === 'partial' && updateB.type === 'partial') {
        const added = new Set([
            ...updateA.added ?? [],
            ...updateB.added ?? []
        ]);
        const deleted = new Set([
            ...updateA.deleted ?? [],
            ...updateB.deleted ?? []
        ]);
        if (updateB.added != null) {
            for (const moduleId of updateB.added){
                deleted.delete(moduleId);
            }
        }
        if (updateB.deleted != null) {
            for (const moduleId of updateB.deleted){
                added.delete(moduleId);
            }
        }
        return {
            type: 'partial',
            added: [
                ...added
            ],
            deleted: [
                ...deleted
            ]
        };
    }
    if (updateA.type === 'added' && updateB.type === 'partial') {
        const modules = new Set([
            ...updateA.modules ?? [],
            ...updateB.added ?? []
        ]);
        for (const moduleId of updateB.deleted ?? []){
            modules.delete(moduleId);
        }
        return {
            type: 'added',
            modules: [
                ...modules
            ]
        };
    }
    if (updateA.type === 'partial' && updateB.type === 'deleted') {
        // We could eagerly return `updateB` here, but this would potentially be
        // incorrect if `updateA` has added modules.
        const modules = new Set(updateB.modules ?? []);
        if (updateA.added != null) {
            for (const moduleId of updateA.added){
                modules.delete(moduleId);
            }
        }
        return {
            type: 'deleted',
            modules: [
                ...modules
            ]
        };
    }
    // Any other update combination is invalid.
    return undefined;
}
function invariant(_, message) {
    throw new Error(`Invariant: ${message}`);
}
const CRITICAL = [
    'bug',
    'error',
    'fatal'
];
function compareByList(list, a, b) {
    const aI = list.indexOf(a) + 1 || list.length;
    const bI = list.indexOf(b) + 1 || list.length;
    return aI - bI;
}
const chunksWithIssues = new Map();
function emitIssues() {
    const issues = [];
    const deduplicationSet = new Set();
    for (const [_, chunkIssues] of chunksWithIssues){
        for (const chunkIssue of chunkIssues){
            if (deduplicationSet.has(chunkIssue.formatted)) continue;
            issues.push(chunkIssue);
            deduplicationSet.add(chunkIssue.formatted);
        }
    }
    sortIssues(issues);
    hooks.issues(issues);
}
function handleIssues(msg) {
    const key = resourceKey(msg.resource);
    let hasCriticalIssues = false;
    for (const issue of msg.issues){
        if (CRITICAL.includes(issue.severity)) {
            hasCriticalIssues = true;
        }
    }
    if (msg.issues.length > 0) {
        chunksWithIssues.set(key, msg.issues);
    } else if (chunksWithIssues.has(key)) {
        chunksWithIssues.delete(key);
    }
    emitIssues();
    return hasCriticalIssues;
}
const SEVERITY_ORDER = [
    'bug',
    'fatal',
    'error',
    'warning',
    'info',
    'log'
];
const CATEGORY_ORDER = [
    'parse',
    'resolve',
    'code generation',
    'rendering',
    'typescript',
    'other'
];
function sortIssues(issues) {
    issues.sort((a, b)=>{
        const first = compareByList(SEVERITY_ORDER, a.severity, b.severity);
        if (first !== 0) return first;
        return compareByList(CATEGORY_ORDER, a.category, b.category);
    });
}
const hooks = {
    beforeRefresh: ()=>{},
    refresh: ()=>{},
    buildOk: ()=>{},
    issues: (_issues)=>{}
};
function setHooks(newHooks) {
    Object.assign(hooks, newHooks);
}
function handleSocketMessage(msg) {
    sortIssues(msg.issues);
    handleIssues(msg);
    switch(msg.type){
        case 'issues':
            break;
        case 'partial':
            // aggregate updates
            aggregateUpdates(msg);
            break;
        default:
            // run single update
            const runHooks = chunkListsWithPendingUpdates.size === 0;
            if (runHooks) hooks.beforeRefresh();
            triggerUpdate(msg);
            if (runHooks) finalizeUpdate();
            break;
    }
}
function finalizeUpdate() {
    hooks.refresh();
    hooks.buildOk();
    // This is used by the Next.js integration test suite to notify it when HMR
    // updates have been completed.
    // TODO: Only run this in test environments (gate by `process.env.__NEXT_TEST_MODE`)
    if (globalThis.__NEXT_HMR_CB) {
        globalThis.__NEXT_HMR_CB();
        globalThis.__NEXT_HMR_CB = null;
    }
}
function subscribeToChunkUpdate(chunkListPath, sendMessage, callback) {
    return subscribeToUpdate({
        path: chunkListPath
    }, sendMessage, callback);
}
function subscribeToUpdate(resource, sendMessage, callback) {
    const key = resourceKey(resource);
    let callbackSet;
    const existingCallbackSet = updateCallbackSets.get(key);
    if (!existingCallbackSet) {
        callbackSet = {
            callbacks: new Set([
                callback
            ]),
            unsubscribe: subscribeToUpdates(sendMessage, resource)
        };
        updateCallbackSets.set(key, callbackSet);
    } else {
        existingCallbackSet.callbacks.add(callback);
        callbackSet = existingCallbackSet;
    }
    return ()=>{
        callbackSet.callbacks.delete(callback);
        if (callbackSet.callbacks.size === 0) {
            callbackSet.unsubscribe();
            updateCallbackSets.delete(key);
        }
    };
}
function triggerUpdate(msg) {
    const key = resourceKey(msg.resource);
    const callbackSet = updateCallbackSets.get(key);
    if (!callbackSet) {
        return;
    }
    for (const callback of callbackSet.callbacks){
        callback(msg);
    }
    if (msg.type === 'notFound') {
        // This indicates that the resource which we subscribed to either does not exist or
        // has been deleted. In either case, we should clear all update callbacks, so if a
        // new subscription is created for the same resource, it will send a new "subscribe"
        // message to the server.
        // No need to send an "unsubscribe" message to the server, it will have already
        // dropped the update stream before sending the "notFound" message.
        updateCallbackSets.delete(key);
    }
}
}),
"[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Navbar
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/OneDrive/Documents/Palstekcorp/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/OneDrive/Documents/Palstekcorp/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$link$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/OneDrive/Documents/Palstekcorp/node_modules/next/link.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
;
;
function Navbar() {
    _s();
    const [open, setOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
        style: {
            background: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem 4rem',
            position: 'sticky',
            top: 0,
            zIndex: 100,
            borderBottom: '1px solid #dde5f0',
            boxShadow: '0 1px 0 #dde5f0'
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$link$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                href: "/",
                style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            width: 36,
                            height: 36,
                            background: '#9b2335',
                            borderRadius: 8,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 4px 12px rgba(155,35,53,0.3)'
                        },
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                            viewBox: "0 0 20 20",
                            width: "20",
                            height: "20",
                            fill: "none",
                            stroke: "#fff",
                            strokeWidth: "2.2",
                            strokeLinecap: "round",
                            strokeLinejoin: "round",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("polyline", {
                                    points: "3,10 8,5 12,10 17,5"
                                }, void 0, false, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                                    lineNumber: 11,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("line", {
                                    x1: "3",
                                    y1: "15",
                                    x2: "17",
                                    y2: "15"
                                }, void 0, false, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                                    lineNumber: 11,
                                    columnNumber: 53
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                            lineNumber: 10,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                        lineNumber: 9,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        style: {
                            fontFamily: "'Outfit',sans-serif",
                            fontSize: '1.2rem',
                            fontWeight: 700,
                            color: '#0b1e3d',
                            letterSpacing: '-0.01em'
                        },
                        children: [
                            "Palstek",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                style: {
                                    color: '#9b2335'
                                },
                                children: "Corp"
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                                lineNumber: 15,
                                columnNumber: 18
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                        lineNumber: 14,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                lineNumber: 8,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    display: 'flex',
                    gap: '2.2rem'
                },
                className: "nav-links",
                children: [
                    'Services',
                    'About',
                    'Process',
                    'Contact'
                ].map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                        href: `#${item.toLowerCase()}`,
                        style: {
                            color: '#4a5e7a',
                            fontSize: '0.88rem',
                            fontWeight: 500
                        },
                        children: item
                    }, item, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                        lineNumber: 20,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                lineNumber: 18,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                href: "#contact",
                style: {
                    background: '#9b2335',
                    color: '#fff',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    padding: '0.62rem 1.4rem',
                    borderRadius: 6,
                    boxShadow: '0 4px 14px rgba(155,35,53,0.3)'
                },
                children: "Get a Free Consult"
            }, void 0, false, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
                lineNumber: 23,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js",
        lineNumber: 7,
        columnNumber: 5
    }, this);
}
_s(Navbar, "xG1TONbKtDWtdOTrXaTAsNhPg/Q=");
_c = Navbar;
var _c;
__turbopack_context__.k.register(_c, "Navbar");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/OneDrive/Documents/Palstekcorp/pages/index.js [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Home
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/OneDrive/Documents/Palstekcorp/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$components$2f$Navbar$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/OneDrive/Documents/Palstekcorp/components/Navbar.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/OneDrive/Documents/Palstekcorp/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/OneDrive/Documents/Palstekcorp/node_modules/next/image.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
;
;
;
const services = [
    {
        icon: 'ti-bulb',
        title: 'IT Consulting & Strategy',
        desc: 'Technology roadmaps, CIO advisory, and IT governance frameworks aligned to your business objectives and long-term goals.'
    },
    {
        icon: 'ti-shield-check',
        title: 'Cybersecurity',
        desc: 'Threat assessments, compliance readiness (SOC 2, HIPAA, ISO 27001), and continuous security monitoring to protect your business.'
    },
    {
        icon: 'ti-headset',
        title: 'Managed IT Support',
        desc: '24/7 helpdesk, proactive monitoring, and SLA-backed managed services to keep your operations running without disruption.'
    },
    {
        icon: 'ti-code',
        title: 'Software & Dev Services',
        desc: 'Custom application development, system integrations, and modernization of legacy platforms built to scale with your business.'
    },
    {
        icon: 'ti-cloud',
        title: 'Cloud & Infrastructure',
        desc: 'Cloud migration, hybrid architecture design, and infrastructure optimization for maximum performance and cost efficiency.'
    }
];
const testimonials = [
    {
        initials: 'JR',
        name: 'James Rowan',
        role: 'CTO, Castlepoint',
        text: 'Palstek overhauled our entire cloud setup in under 60 days. The savings were immediate and the transition was seamless.'
    },
    {
        initials: 'SP',
        name: 'Sandra Park',
        role: 'VP IT, Altis Health',
        text: 'Our security audit went from a source of dread to a point of pride. Palstek got us compliant and gave our clients real confidence.'
    },
    {
        initials: 'MO',
        name: 'Marcus Ortiz',
        role: 'COO, Zentra Capital',
        text: "I've worked with big consultancies and boutique firms. Palstek gives you the best of both — senior expertise with real responsiveness."
    },
    {
        initials: 'AL',
        name: 'Angela Lewis',
        role: 'Director of Ops, Bravo Logistics',
        text: "The custom software they built replaced three separate tools. It's faster, fits our workflow perfectly, and the team was a pleasure."
    }
];
const steps = [
    {
        n: '01',
        title: 'Discovery',
        desc: 'We audit your current state, understand your goals, and identify the highest-leverage opportunities.'
    },
    {
        n: '02',
        title: 'Strategy',
        desc: 'A prioritized roadmap with clear milestones, timelines, and measurable success criteria.'
    },
    {
        n: '03',
        title: 'Execution',
        desc: 'Hands-on delivery alongside your team, with weekly reporting and full transparency.'
    },
    {
        n: '04',
        title: 'Optimization',
        desc: 'Post-project reviews, performance tuning, and ongoing support to lock in results.'
    }
];
const s = {
    btn: {
        background: '#9b2335',
        color: '#fff',
        padding: '0.9rem 2rem',
        borderRadius: 6,
        fontSize: '0.92rem',
        fontWeight: 600,
        border: 'none',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        boxShadow: '0 4px 16px rgba(21,88,214,0.3)'
    },
    btnOut: {
        background: '#fff',
        color: '#0b1e3d',
        padding: '0.88rem 1.8rem',
        borderRadius: 6,
        fontSize: '0.9rem',
        fontWeight: 600,
        border: '1.5px solid #e8d0d4',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8
    },
    card: {
        background: '#fff',
        border: '1px solid #e8d0d4',
        borderRadius: 12,
        padding: '2rem',
        transition: 'all 0.25s'
    },
    sec: {
        padding: '6rem 4rem'
    },
    eye: {
        fontSize: '0.7rem',
        fontWeight: 600,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        color: '#9b2335',
        marginBottom: '0.8rem',
        display: 'flex',
        alignItems: 'center',
        gap: 8
    },
    h2: {
        fontFamily: "'DM Serif Display',serif",
        fontSize: '2.6rem',
        color: '#0b1e3d',
        lineHeight: 1.15,
        marginBottom: '1rem',
        fontWeight: 400
    },
    sub: {
        color: '#4a5e7a',
        fontSize: '0.95rem',
        lineHeight: 1.85,
        maxWidth: 520,
        fontWeight: 300,
        marginBottom: '3rem'
    }
};
function Home() {
    _s();
    const [form, setForm] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])({
        first_name: '',
        last_name: '',
        email: '',
        company: '',
        service: '',
        message: ''
    });
    const [status, setStatus] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [sending, setSending] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false);
    async function handleSubmit(e) {
        e.preventDefault();
        setSending(true);
        setStatus('');
        const data = new FormData();
        Object.entries(form).forEach(([k, v])=>data.append(k, v));
        data.append('access_key', 'YOUR_WEB3FORMS_ACCESS_KEY');
        data.append('subject', 'New enquiry from Palstek Corp website');
        data.append('from_name', 'Palstek Corp Website');
        try {
            const res = await fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                body: data
            });
            const json = await res.json();
            setStatus(json.success ? 'success' : 'error');
        } catch  {
            setStatus('error');
        }
        setSending(false);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$components$2f$Navbar$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 61,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                style: {
                    background: '#fff',
                    padding: '0',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    minHeight: '88vh',
                    borderBottom: '1px solid #dde5f0'
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            padding: '6rem 4rem',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...s.eye
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        style: {
                                            display: 'block',
                                            width: 20,
                                            height: 2,
                                            background: '#9b2335',
                                            borderRadius: 2
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 67,
                                        columnNumber: 13
                                    }, this),
                                    "IT Consulting & Technology Solutions"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 66,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                style: {
                                    fontFamily: "'DM Serif Display',serif",
                                    fontSize: '4rem',
                                    lineHeight: 1.06,
                                    color: '#0b1e3d',
                                    fontWeight: 400,
                                    marginBottom: '1.5rem'
                                },
                                children: [
                                    "Technology that ",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                                        style: {
                                            color: '#1558d6',
                                            fontStyle: 'italic'
                                        },
                                        children: "works"
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 71,
                                        columnNumber: 29
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 71,
                                        columnNumber: 88
                                    }, this),
                                    "for your business"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 70,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                style: {
                                    color: '#4a5e7a',
                                    fontSize: '1rem',
                                    lineHeight: 1.85,
                                    marginBottom: '2.5rem',
                                    fontWeight: 300,
                                    maxWidth: 480
                                },
                                children: "Palstek Corp delivers end-to-end IT consulting, cybersecurity, cloud infrastructure, and managed support — so your team can focus on what matters most."
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 73,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: 'flex',
                                    gap: '1.2rem',
                                    flexWrap: 'wrap'
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "#contact",
                                        style: {
                                            ...s.btn,
                                            textDecoration: 'none'
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                className: "ti ti-calendar",
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 78,
                                                columnNumber: 15
                                            }, this),
                                            " Schedule a Consultation"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 77,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "#services",
                                        style: {
                                            ...s.btnOut,
                                            textDecoration: 'none'
                                        },
                                        children: [
                                            "Our Services ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                className: "ti ti-arrow-right",
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 81,
                                                columnNumber: 28
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 80,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 76,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(4,1fr)',
                                    gap: '1.5rem',
                                    marginTop: '3.5rem',
                                    paddingTop: '2.5rem',
                                    borderTop: '1px solid #e8d0d4'
                                },
                                children: [
                                    [
                                        '10+',
                                        'Years'
                                    ],
                                    [
                                        '150+',
                                        'Projects'
                                    ],
                                    [
                                        '99%',
                                        'Uptime'
                                    ],
                                    [
                                        '24/7',
                                        'Support'
                                    ]
                                ].map(([n, l])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    fontFamily: "'DM Serif Display',serif",
                                                    fontSize: '2rem',
                                                    color: '#0b1e3d',
                                                    fontWeight: 400
                                                },
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        color: '#9b2335'
                                                    },
                                                    children: n
                                                }, void 0, false, {
                                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                    lineNumber: 87,
                                                    columnNumber: 117
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 87,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    fontSize: '0.75rem',
                                                    color: '#8a9ab8',
                                                    letterSpacing: '0.06em',
                                                    textTransform: 'uppercase'
                                                },
                                                children: l
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 88,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, l, true, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 86,
                                        columnNumber: 15
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 84,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 65,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            position: 'relative',
                            overflow: 'hidden'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                src: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=900&q=80",
                                alt: "IT professionals in a strategy meeting",
                                fill: true,
                                style: {
                                    objectFit: 'cover'
                                },
                                priority: true
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 94,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    position: 'absolute',
                                    inset: 0,
                                    background: 'linear-gradient(to right, rgba(255,255,255,0.15), transparent)'
                                }
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 101,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 93,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 64,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    background: '#0b1e3d',
                    padding: '1.4rem 4rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3rem'
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        style: {
                            fontSize: '0.7rem',
                            letterSpacing: '0.14em',
                            textTransform: 'uppercase',
                            color: 'rgba(255,255,255,0.4)',
                            fontWeight: 600,
                            whiteSpace: 'nowrap'
                        },
                        children: "Trusted by"
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 107,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: 'flex',
                            gap: '3rem',
                            flexWrap: 'wrap'
                        },
                        children: [
                            'Meridian Group',
                            'Castlepoint',
                            'Altis Health',
                            'Bravo Logistics',
                            'Zentra Capital'
                        ].map((n)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                style: {
                                    fontSize: '0.9rem',
                                    color: 'rgba(255,255,255,0.55)',
                                    fontWeight: 600
                                },
                                children: n
                            }, n, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 110,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 108,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 106,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                style: {
                    ...s.sec,
                    background: '#f7f0f1'
                },
                id: "services",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: s.eye,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                style: {
                                    display: 'block',
                                    width: 20,
                                    height: 2,
                                    background: '#9b2335',
                                    borderRadius: 2
                                }
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 117,
                                columnNumber: 28
                            }, this),
                            "What we do"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 117,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: s.h2,
                        children: [
                            "Full-spectrum IT services",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 118,
                                columnNumber: 52
                            }, this),
                            "under one roof"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 118,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        style: s.sub,
                        children: "From strategy to execution, we cover every layer of your technology so you never need to stitch together multiple vendors."
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 119,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: 'grid',
                            gridTemplateColumns: 'repeat(3,1fr)',
                            gap: '1.5rem'
                        },
                        children: [
                            services.map((svc)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        ...s.card,
                                        cursor: 'default'
                                    },
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            style: {
                                                width: 50,
                                                height: 50,
                                                borderRadius: 12,
                                                background: '#f7f0f1',
                                                border: '1px solid #e8d0d4',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                marginBottom: '1.5rem',
                                                color: '#1558d6',
                                                fontSize: '1.4rem'
                                            },
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                className: `ti ${svc.icon}`,
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 124,
                                                columnNumber: 17
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 123,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                            style: {
                                                fontSize: '1rem',
                                                fontWeight: 700,
                                                color: '#0b1e3d',
                                                marginBottom: '0.7rem'
                                            },
                                            children: svc.title
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 126,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            style: {
                                                fontSize: '0.85rem',
                                                color: '#4a5e7a',
                                                lineHeight: 1.78,
                                                fontWeight: 300
                                            },
                                            children: svc.desc
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 127,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                            href: "#contact",
                                            style: {
                                                fontSize: '0.8rem',
                                                color: '#9b2335',
                                                marginTop: '1.3rem',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: 5,
                                                fontWeight: 600
                                            },
                                            children: [
                                                "Get started ",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                    className: "ti ti-arrow-right",
                                                    "aria-hidden": "true"
                                                }, void 0, false, {
                                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                    lineNumber: 129,
                                                    columnNumber: 29
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 128,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, svc.title, true, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 122,
                                    columnNumber: 13
                                }, this)),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...s.card,
                                    background: '#9b2335',
                                    border: 'none',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center'
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                        className: "ti ti-message-circle",
                                        style: {
                                            fontSize: '2rem',
                                            color: 'rgba(255,255,255,0.6)',
                                            marginBottom: '1rem'
                                        },
                                        "aria-hidden": "true"
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 134,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                        style: {
                                            fontSize: '1rem',
                                            fontWeight: 700,
                                            color: '#fff',
                                            marginBottom: '0.7rem'
                                        },
                                        children: "Not sure where to start?"
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 135,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        style: {
                                            fontSize: '0.85rem',
                                            color: 'rgba(255,255,255,0.7)',
                                            lineHeight: 1.75,
                                            fontWeight: 300,
                                            marginBottom: '1.5rem'
                                        },
                                        children: "We will help you figure it out with no commitment required."
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 136,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "#contact",
                                        style: {
                                            background: '#fff',
                                            color: '#9b2335',
                                            padding: '0.7rem 1.4rem',
                                            borderRadius: 6,
                                            fontSize: '0.85rem',
                                            fontWeight: 700,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 6,
                                            alignSelf: 'flex-start'
                                        },
                                        children: [
                                            "Talk to an expert ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                className: "ti ti-arrow-right",
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 138,
                                                columnNumber: 33
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 137,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 133,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 120,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 116,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                style: {
                    background: '#fff',
                    padding: '0',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    minHeight: 560,
                    borderTop: '1px solid #e8d0d4',
                    borderBottom: '1px solid #dde5f0'
                },
                id: "about",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            position: 'relative',
                            overflow: 'hidden',
                            minHeight: 500
                        },
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                            src: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=900&q=80",
                            alt: "Team discussing IT solutions",
                            fill: true,
                            style: {
                                objectFit: 'cover'
                            }
                        }, void 0, false, {
                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                            lineNumber: 147,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 146,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            padding: '5rem 4rem',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: s.eye,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        style: {
                                            display: 'block',
                                            width: 20,
                                            height: 2,
                                            background: '#9b2335',
                                            borderRadius: 2
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 155,
                                        columnNumber: 30
                                    }, this),
                                    "About Palstek Corp"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 155,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                style: {
                                    ...s.h2
                                },
                                children: [
                                    "Boutique expertise.",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 156,
                                        columnNumber: 52
                                    }, this),
                                    "Enterprise-grade delivery."
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 156,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                style: {
                                    color: '#4a5e7a',
                                    fontSize: '0.92rem',
                                    lineHeight: 1.85,
                                    fontWeight: 300,
                                    marginBottom: '1rem'
                                },
                                children: "Palstek Corp was built on a simple idea: businesses deserve an IT partner that actually understands their goals, not just their ticket queue. We work as an extension of your team."
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 157,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                style: {
                                    color: '#4a5e7a',
                                    fontSize: '0.92rem',
                                    lineHeight: 1.85,
                                    fontWeight: 300,
                                    marginBottom: '1.8rem'
                                },
                                children: "Our consultants bring deep experience across healthcare, finance, logistics, and professional services — with the technical depth to deliver, not just advise."
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 160,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: 'flex',
                                    gap: '0.6rem',
                                    flexWrap: 'wrap'
                                },
                                children: [
                                    'AWS Partner',
                                    'Microsoft Gold',
                                    'SOC 2 Advisory',
                                    'ISO 27001 Aligned'
                                ].map((c)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        style: {
                                            background: '#f7f0f1',
                                            border: '1px solid #e8d0d4',
                                            color: '#0b1e3d',
                                            fontSize: '0.75rem',
                                            padding: '0.4rem 1rem',
                                            borderRadius: 100,
                                            fontWeight: 600
                                        },
                                        children: c
                                    }, c, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 165,
                                        columnNumber: 15
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 163,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 154,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 145,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                style: {
                    background: '#0b1e3d',
                    padding: '6rem 4rem',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '4rem',
                    alignItems: 'center'
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...s.eye,
                                    color: '#e8909a'
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        style: {
                                            display: 'block',
                                            width: 20,
                                            height: 2,
                                            background: '#6fa3ff',
                                            borderRadius: 2
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 174,
                                        columnNumber: 51
                                    }, this),
                                    "Our Approach"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 174,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                style: {
                                    fontFamily: "'DM Serif Display',serif",
                                    fontSize: '2.6rem',
                                    color: '#fff',
                                    lineHeight: 1.15,
                                    marginBottom: '1rem',
                                    fontWeight: 400
                                },
                                children: "Practical solutions that drive real results"
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 175,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                style: {
                                    color: '#8a9ab8',
                                    fontSize: '0.95rem',
                                    lineHeight: 1.85,
                                    fontWeight: 300,
                                    marginBottom: '2rem'
                                },
                                children: "We don't believe in cookie-cutter answers. Every engagement starts with deep discovery so our recommendations are grounded in your specific context, constraints, and goals."
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 178,
                                columnNumber: 11
                            }, this),
                            [
                                'Dedicated senior consultants on every project',
                                'Weekly progress reports, no surprises',
                                'Fixed-scope or flexible retainer engagements',
                                'Post-delivery support included as standard'
                            ].map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 12,
                                        marginBottom: '1rem'
                                    },
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            style: {
                                                width: 24,
                                                height: 24,
                                                borderRadius: '50%',
                                                background: 'rgba(26,108,255,0.2)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0
                                            },
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                className: "ti ti-check",
                                                style: {
                                                    fontSize: '0.8rem',
                                                    color: '#e8909a'
                                                },
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 184,
                                                columnNumber: 17
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 183,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            style: {
                                                color: '#c8d8f0',
                                                fontSize: '0.9rem',
                                                fontWeight: 300
                                            },
                                            children: item
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 186,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, item, true, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 182,
                                    columnNumber: 13
                                }, this))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 173,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '1rem'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    borderRadius: 12,
                                    overflow: 'hidden',
                                    height: 220,
                                    position: 'relative'
                                },
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                    src: "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=600&q=80",
                                    alt: "Team collaboration",
                                    fill: true,
                                    style: {
                                        objectFit: 'cover'
                                    }
                                }, void 0, false, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 192,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 191,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    borderRadius: 12,
                                    overflow: 'hidden',
                                    height: 220,
                                    position: 'relative',
                                    marginTop: '2rem'
                                },
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                    src: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&q=80",
                                    alt: "IT solution consulting",
                                    fill: true,
                                    style: {
                                        objectFit: 'cover'
                                    }
                                }, void 0, false, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 195,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 194,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    borderRadius: 12,
                                    overflow: 'hidden',
                                    height: 220,
                                    position: 'relative',
                                    marginTop: '-2rem'
                                },
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                    src: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&q=80",
                                    alt: "Business meeting",
                                    fill: true,
                                    style: {
                                        objectFit: 'cover'
                                    }
                                }, void 0, false, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 198,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 197,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    borderRadius: 12,
                                    overflow: 'hidden',
                                    height: 220,
                                    position: 'relative'
                                },
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                    src: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&q=80",
                                    alt: "Team working together",
                                    fill: true,
                                    style: {
                                        objectFit: 'cover'
                                    }
                                }, void 0, false, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 201,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 200,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 190,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 172,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                style: {
                    ...s.sec,
                    background: '#fff'
                },
                id: "process",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: s.eye,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                style: {
                                    display: 'block',
                                    width: 20,
                                    height: 2,
                                    background: '#9b2335',
                                    borderRadius: 2
                                }
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 208,
                                columnNumber: 28
                            }, this),
                            "How we work"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 208,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: s.h2,
                        children: [
                            "A repeatable process",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 209,
                                columnNumber: 47
                            }, this),
                            "that delivers results"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 209,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: 'grid',
                            gridTemplateColumns: 'repeat(4,1fr)',
                            gap: '2rem',
                            marginTop: '3rem',
                            position: 'relative'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    position: 'absolute',
                                    top: 22,
                                    left: 'calc(12.5% + 16px)',
                                    right: 'calc(12.5% + 16px)',
                                    height: 2,
                                    background: '#e8d0d4',
                                    borderRadius: 2
                                }
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 211,
                                columnNumber: 11
                            }, this),
                            steps.map((step, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        textAlign: 'center',
                                        padding: '0 1rem'
                                    },
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            style: {
                                                width: 46,
                                                height: 46,
                                                borderRadius: '50%',
                                                background: i === 0 ? '#9b2335' : '#f9edef',
                                                border: `2px solid ${i === 0 ? '#9b2335' : '#e8d0d4'}`,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                margin: '0 auto 1.5rem',
                                                fontSize: '0.82rem',
                                                fontWeight: 700,
                                                color: i === 0 ? '#fff' : '#0b1e3d',
                                                position: 'relative',
                                                zIndex: 1,
                                                boxShadow: i === 0 ? '0 6px 20px rgba(155,35,53,0.4)' : 'none'
                                            },
                                            children: step.n
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 214,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                                            style: {
                                                fontSize: '0.92rem',
                                                fontWeight: 700,
                                                color: '#0b1e3d',
                                                marginBottom: '0.6rem'
                                            },
                                            children: step.title
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 217,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            style: {
                                                fontSize: '0.82rem',
                                                color: '#4a5e7a',
                                                lineHeight: 1.7,
                                                fontWeight: 300
                                            },
                                            children: step.desc
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 218,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, step.n, true, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 213,
                                    columnNumber: 13
                                }, this))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 210,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 207,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                style: {
                    position: 'relative',
                    height: 480,
                    overflow: 'hidden'
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                        src: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=1400&q=80",
                        alt: "Professional IT team meeting",
                        fill: true,
                        style: {
                            objectFit: 'cover'
                        }
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 226,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            position: 'absolute',
                            inset: 0,
                            background: 'rgba(11,30,61,0.72)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'column',
                            textAlign: 'center',
                            padding: '2rem'
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                style: {
                                    fontFamily: "'DM Serif Display',serif",
                                    fontSize: '3rem',
                                    color: '#fff',
                                    fontWeight: 400,
                                    marginBottom: '1rem',
                                    maxWidth: 640,
                                    lineHeight: 1.2
                                },
                                children: "Ready to transform your IT infrastructure?"
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 233,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                style: {
                                    color: 'rgba(255,255,255,0.7)',
                                    fontSize: '1rem',
                                    marginBottom: '2rem',
                                    fontWeight: 300
                                },
                                children: "Join 40+ companies already working with Palstek Corp."
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 236,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                href: "#contact",
                                style: {
                                    ...s.btn,
                                    textDecoration: 'none',
                                    fontSize: '1rem',
                                    padding: '1rem 2.5rem'
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                        className: "ti ti-calendar",
                                        "aria-hidden": "true"
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 238,
                                        columnNumber: 13
                                    }, this),
                                    " Schedule a Free Consultation"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 237,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 232,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 225,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                style: {
                    ...s.sec,
                    background: '#f7f0f1'
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: s.eye,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                style: {
                                    display: 'block',
                                    width: 20,
                                    height: 2,
                                    background: '#9b2335',
                                    borderRadius: 2
                                }
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 245,
                                columnNumber: 28
                            }, this),
                            "Client feedback"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 245,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: s.h2,
                        children: "What our clients say"
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 246,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '1.5rem',
                            marginTop: '1rem'
                        },
                        children: testimonials.map((t)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...s.card
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            fontFamily: "'DM Serif Display',serif",
                                            fontSize: '2.5rem',
                                            color: '#9b2335',
                                            lineHeight: 1,
                                            marginBottom: '0.8rem',
                                            opacity: 0.5
                                        },
                                        children: '"'
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 250,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        style: {
                                            fontSize: '0.9rem',
                                            color: '#4a5e7a',
                                            lineHeight: 1.82,
                                            fontWeight: 300,
                                            marginBottom: '1.5rem'
                                        },
                                        children: t.text
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 251,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 12,
                                            paddingTop: '1.2rem',
                                            borderTop: '1px solid #e8d0d4'
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    width: 38,
                                                    height: 38,
                                                    borderRadius: '50%',
                                                    background: '#9b2335',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 700,
                                                    color: '#fff'
                                                },
                                                children: t.initials
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 253,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            fontSize: '0.85rem',
                                                            fontWeight: 700,
                                                            color: '#0b1e3d'
                                                        },
                                                        children: t.name
                                                    }, void 0, false, {
                                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                        lineNumber: 255,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            fontSize: '0.76rem',
                                                            color: '#8a9ab8',
                                                            marginTop: 2
                                                        },
                                                        children: t.role
                                                    }, void 0, false, {
                                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                        lineNumber: 256,
                                                        columnNumber: 19
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 254,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 252,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, t.name, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 249,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 247,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 244,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                style: {
                    ...s.sec,
                    background: '#fff'
                },
                id: "contact",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    style: {
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '5rem',
                        maxWidth: 1100,
                        margin: '0 auto'
                    },
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: s.eye,
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            style: {
                                                display: 'block',
                                                width: 20,
                                                height: 2,
                                                background: '#9b2335',
                                                borderRadius: 2
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 268,
                                            columnNumber: 32
                                        }, this),
                                        "Get in touch"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 268,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    style: s.h2,
                                    children: "Let's talk about your IT challenges"
                                }, void 0, false, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 269,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    style: {
                                        color: '#4a5e7a',
                                        fontSize: '0.93rem',
                                        lineHeight: 1.85,
                                        fontWeight: 300,
                                        marginBottom: '2rem'
                                    },
                                    children: "Fill out the form and we'll get back to you within one business day to schedule a free discovery call."
                                }, void 0, false, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 270,
                                    columnNumber: 13
                                }, this),
                                [
                                    [
                                        'ti-mail',
                                        'info@palstekcorp.com'
                                    ],
                                    [
                                        'ti-map-pin',
                                        'Serving clients nationwide'
                                    ],
                                    [
                                        'ti-clock',
                                        'Mon – Fri, 9am – 6pm'
                                    ],
                                    [
                                        'ti-globe',
                                        'palstekcorp.com'
                                    ]
                                ].map(([icon, text])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 12,
                                            marginBottom: '1rem',
                                            color: '#4a5e7a',
                                            fontSize: '0.87rem',
                                            padding: '0.9rem 1.1rem',
                                            background: '#f7f0f1',
                                            border: '1px solid #e8d0d4',
                                            borderRadius: 8,
                                            fontWeight: 500
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                className: `ti ${icon}`,
                                                style: {
                                                    color: '#9b2335',
                                                    fontSize: '1.1rem',
                                                    flexShrink: 0
                                                },
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 280,
                                                columnNumber: 17
                                            }, this),
                                            text
                                        ]
                                    }, text, true, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 279,
                                        columnNumber: 15
                                    }, this)),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        marginTop: '2rem',
                                        borderRadius: 12,
                                        overflow: 'hidden',
                                        position: 'relative',
                                        height: 220
                                    },
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                        src: "https://images.unsplash.com/photo-1556761175-4b46a572b786?w=700&q=80",
                                        alt: "Consulting team",
                                        fill: true,
                                        style: {
                                            objectFit: 'cover'
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 285,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 284,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                            lineNumber: 267,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                                onSubmit: handleSubmit,
                                style: {
                                    background: '#fff',
                                    border: '1px solid #e8d0d4',
                                    borderRadius: 16,
                                    padding: '2.5rem',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '1.2rem',
                                    boxShadow: '0 12px 50px rgba(155,35,53,0.08)'
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: 'grid',
                                            gridTemplateColumns: '1fr 1fr',
                                            gap: '1.2rem'
                                        },
                                        children: [
                                            [
                                                'first_name',
                                                'First name',
                                                'Jane'
                                            ],
                                            [
                                                'last_name',
                                                'Last name',
                                                'Smith'
                                            ]
                                        ].map(([k, l, p])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: 7
                                                },
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                        style: {
                                                            fontSize: '0.73rem',
                                                            color: '#4a5e7a',
                                                            letterSpacing: '0.07em',
                                                            textTransform: 'uppercase',
                                                            fontWeight: 600
                                                        },
                                                        children: l
                                                    }, void 0, false, {
                                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                        lineNumber: 293,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        value: form[k],
                                                        onChange: (e)=>setForm({
                                                                ...form,
                                                                [k]: e.target.value
                                                            }),
                                                        placeholder: p,
                                                        required: true,
                                                        style: {
                                                            padding: '0.82rem 1.1rem',
                                                            borderRadius: 8,
                                                            border: '1.5px solid #e8d0d4',
                                                            background: '#fdf6f7',
                                                            color: '#1a2540',
                                                            fontSize: '0.9rem',
                                                            fontFamily: "'Outfit',sans-serif",
                                                            outline: 'none',
                                                            width: '100%'
                                                        }
                                                    }, void 0, false, {
                                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                        lineNumber: 294,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, k, true, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 292,
                                                columnNumber: 19
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 290,
                                        columnNumber: 15
                                    }, this),
                                    [
                                        [
                                            'email',
                                            'Work email',
                                            'jane@company.com',
                                            'email'
                                        ],
                                        [
                                            'company',
                                            'Company',
                                            'Your company name',
                                            'text'
                                        ]
                                    ].map(([k, l, p, t])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            style: {
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 7
                                            },
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                    style: {
                                                        fontSize: '0.73rem',
                                                        color: '#4a5e7a',
                                                        letterSpacing: '0.07em',
                                                        textTransform: 'uppercase',
                                                        fontWeight: 600
                                                    },
                                                    children: l
                                                }, void 0, false, {
                                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                    lineNumber: 300,
                                                    columnNumber: 19
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: t,
                                                    value: form[k],
                                                    onChange: (e)=>setForm({
                                                            ...form,
                                                            [k]: e.target.value
                                                        }),
                                                    placeholder: p,
                                                    required: k === 'email',
                                                    style: {
                                                        padding: '0.82rem 1.1rem',
                                                        borderRadius: 8,
                                                        border: '1.5px solid #e8d0d4',
                                                        background: '#fdf6f7',
                                                        color: '#1a2540',
                                                        fontSize: '0.9rem',
                                                        fontFamily: "'Outfit',sans-serif",
                                                        outline: 'none',
                                                        width: '100%'
                                                    }
                                                }, void 0, false, {
                                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                    lineNumber: 301,
                                                    columnNumber: 19
                                                }, this)
                                            ]
                                        }, k, true, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 299,
                                            columnNumber: 17
                                        }, this)),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 7
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                style: {
                                                    fontSize: '0.73rem',
                                                    color: '#4a5e7a',
                                                    letterSpacing: '0.07em',
                                                    textTransform: 'uppercase',
                                                    fontWeight: 600
                                                },
                                                children: "Service of interest"
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 305,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                                value: form.service,
                                                onChange: (e)=>setForm({
                                                        ...form,
                                                        service: e.target.value
                                                    }),
                                                style: {
                                                    padding: '0.82rem 1.1rem',
                                                    borderRadius: 8,
                                                    border: '1.5px solid #e8d0d4',
                                                    background: '#fdf6f7',
                                                    color: '#1a2540',
                                                    fontSize: '0.9rem',
                                                    fontFamily: "'Outfit',sans-serif",
                                                    outline: 'none',
                                                    width: '100%'
                                                },
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                        value: "",
                                                        children: "Select a service…"
                                                    }, void 0, false, {
                                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                        lineNumber: 307,
                                                        columnNumber: 19
                                                    }, this),
                                                    [
                                                        'IT Consulting & Strategy',
                                                        'Cybersecurity',
                                                        'Managed IT Support',
                                                        'Software & Dev Services',
                                                        'Cloud & Infrastructure',
                                                        'Not sure — need guidance'
                                                    ].map((o)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                            children: o
                                                        }, o, false, {
                                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                            lineNumber: 308,
                                                            columnNumber: 173
                                                        }, this))
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 306,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 304,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 7
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                style: {
                                                    fontSize: '0.73rem',
                                                    color: '#4a5e7a',
                                                    letterSpacing: '0.07em',
                                                    textTransform: 'uppercase',
                                                    fontWeight: 600
                                                },
                                                children: "Tell us about your challenge"
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 312,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
                                                value: form.message,
                                                onChange: (e)=>setForm({
                                                        ...form,
                                                        message: e.target.value
                                                    }),
                                                placeholder: "Briefly describe what you're trying to achieve…",
                                                rows: 5,
                                                style: {
                                                    padding: '0.82rem 1.1rem',
                                                    borderRadius: 8,
                                                    border: '1.5px solid #e8d0d4',
                                                    background: '#fdf6f7',
                                                    color: '#1a2540',
                                                    fontSize: '0.9rem',
                                                    fontFamily: "'Outfit',sans-serif",
                                                    outline: 'none',
                                                    width: '100%',
                                                    resize: 'vertical',
                                                    lineHeight: 1.6
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 313,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 311,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "submit",
                                        disabled: sending,
                                        style: {
                                            ...s.btn,
                                            alignSelf: 'flex-start',
                                            opacity: sending ? 0.6 : 1
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                className: "ti ti-send",
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                                lineNumber: 316,
                                                columnNumber: 17
                                            }, this),
                                            sending ? 'Sending…' : 'Send message'
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 315,
                                        columnNumber: 15
                                    }, this),
                                    status === 'success' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            fontSize: '0.85rem',
                                            padding: '0.9rem 1.1rem',
                                            borderRadius: 8,
                                            background: 'rgba(29,158,117,0.08)',
                                            border: '1px solid rgba(29,158,117,0.25)',
                                            color: '#1a8f69'
                                        },
                                        children: "Message sent! We'll be in touch within one business day."
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 319,
                                        columnNumber: 40
                                    }, this),
                                    status === 'error' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            fontSize: '0.85rem',
                                            padding: '0.9rem 1.1rem',
                                            borderRadius: 8,
                                            background: 'rgba(226,75,74,0.07)',
                                            border: '1px solid rgba(226,75,74,0.2)',
                                            color: '#c0392b'
                                        },
                                        children: "Something went wrong. Please try again."
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 320,
                                        columnNumber: 38
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 289,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                            lineNumber: 288,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                    lineNumber: 266,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 265,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                style: {
                    background: '#0b1e3d',
                    padding: '2.2rem 4rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    width: 28,
                                    height: 28,
                                    background: '#9b2335',
                                    borderRadius: 6,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                },
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                    viewBox: "0 0 20 20",
                                    width: "16",
                                    height: "16",
                                    fill: "none",
                                    stroke: "#fff",
                                    strokeWidth: "2.2",
                                    strokeLinecap: "round",
                                    strokeLinejoin: "round",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("polyline", {
                                            points: "3,10 8,5 12,10 17,5"
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 331,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("line", {
                                            x1: "3",
                                            y1: "15",
                                            x2: "17",
                                            y2: "15"
                                        }, void 0, false, {
                                            fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                            lineNumber: 331,
                                            columnNumber: 55
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                    lineNumber: 330,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 329,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                style: {
                                    fontFamily: "'Outfit',sans-serif",
                                    fontSize: '1rem',
                                    fontWeight: 700,
                                    color: '#fff'
                                },
                                children: [
                                    "Palstek",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        style: {
                                            color: '#e8909a'
                                        },
                                        children: "Corp"
                                    }, void 0, false, {
                                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                        lineNumber: 334,
                                        columnNumber: 111
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 334,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 328,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: 'flex',
                            gap: '2rem'
                        },
                        children: [
                            'Services',
                            'About',
                            'Process',
                            'Contact'
                        ].map((l)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                href: `#${l.toLowerCase()}`,
                                style: {
                                    fontSize: '0.8rem',
                                    color: 'rgba(255,255,255,0.4)'
                                },
                                children: l
                            }, l, false, {
                                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                                lineNumber: 338,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 336,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$OneDrive$2f$Documents$2f$Palstekcorp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        style: {
                            fontSize: '0.78rem',
                            color: 'rgba(255,255,255,0.35)'
                        },
                        children: "© 2026 Palstek Corp. All rights reserved."
                    }, void 0, false, {
                        fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                        lineNumber: 341,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/OneDrive/Documents/Palstekcorp/pages/index.js",
                lineNumber: 327,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true);
}
_s(Home, "3WU/J6TpfJVTyyTU6EX9hPBPOF8=");
_c = Home;
var _c;
__turbopack_context__.k.register(_c, "Home");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[next]/entry/page-loader.ts { PAGE => \"[project]/OneDrive/Documents/Palstekcorp/pages/index.js [client] (ecmascript)\" } [client] (ecmascript)", ((__turbopack_context__, module, exports) => {

const PAGE_PATH = "/";
(window.__NEXT_P = window.__NEXT_P || []).push([
    PAGE_PATH,
    ()=>{
        return __turbopack_context__.r("[project]/OneDrive/Documents/Palstekcorp/pages/index.js [client] (ecmascript)");
    }
]);
// @ts-expect-error module.hot exists
if ("TURBOPACK compile-time truthy", 1) {
    // @ts-expect-error module.hot exists
    module.hot.dispose(function() {
        window.__NEXT_P.push([
            PAGE_PATH
        ]);
    });
}
}),
"[hmr-entry]/hmr-entry.js { ENTRY => \"[project]/OneDrive/Documents/Palstekcorp/pages/index\" }", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.r("[next]/entry/page-loader.ts { PAGE => \"[project]/OneDrive/Documents/Palstekcorp/pages/index.js [client] (ecmascript)\" } [client] (ecmascript)");
}),
]);

//# sourceMappingURL=%5Broot-of-the-server%5D__0j1im6f._.js.map