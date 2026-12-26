/* Lodestar kit 0.1.0 */
// ../ui/src/paths.js
var base = "../../shared/";
function artBase() {
	return base;
}
function setArtBase(next) {
	base = next.endsWith("/") ? next : next + "/";
}
// ../../node_modules/svelte/src/internal/client/constants.js
/**
* An effect that does not destroy its child effects when it reruns.
* Runs as part of render effects, i.e. not eagerly as part of tree traversal or effect flushing.
*/
var MANAGED_EFFECT = 1 << 24;
var CLEAN = 1024;
var DIRTY = 2048;
var MAYBE_DIRTY = 4096;
var INERT = 8192;
var DESTROYED = 16384;
/** Set once a reaction has run for the first time */
var REACTION_RAN = 32768;
/** Effect is in the process of getting destroyed. Can be observed in child teardown functions */
var DESTROYING = 1 << 25;
/**
* 'Transparent' effects do not create a transition boundary.
* This is on a block effect 99% of the time but may also be on a branch effect if its parent block effect was pruned
*/
var EFFECT_TRANSPARENT = 65536;
var EFFECT_PRESERVED = 1 << 19;
var EFFECT_OFFSCREEN = 1 << 25;
var REACTION_IS_UPDATING = 1 << 21;
var ASYNC = 1 << 22;
var ERROR_VALUE = 1 << 23;
/** A run of the reaction asked for an abort signal (see `getAbortSignal`) */
var HAS_ABORT_CONTROLLER = 1 << 27;
/** The global state of the derived is a value that was assigned to it, rather than a run of it */
var ASSIGNED = 1 << 26;
var STATE_SYMBOL = Symbol("$state");
/** Marks component export objects, so that `proxy(...)` leaves them untouched */
var COMPONENT_SYMBOL = Symbol("component");
var LEGACY_PROPS = Symbol("legacy props");
var ATTRIBUTES_CACHE = Symbol("attributes");
var CLASS_CACHE = Symbol("class");
var STYLE_CACHE = Symbol("style");
var TEXT_CACHE = Symbol("text");
var FORM_RESET_HANDLER = Symbol("form reset");
/** allow users to ignore aborted signal errors if `reason.name === 'StaleReactionError` */
var STALE_REACTION = new class StaleReactionError extends Error {
	name = "StaleReactionError";
	message = "The reaction that called `getAbortSignal()` was re-run or destroyed";
}();
var IS_XHTML = !!globalThis.document?.contentType && /* @__PURE__ */ globalThis.document.contentType.includes("xml");
var CUSTOM_RENDERER_NODE_TYPE_MAP = {
	fragment: 11,
	element: 1,
	text: 3,
	comment: 8
};
// ../../node_modules/svelte/src/constants.js
var HYDRATION_ERROR = {};
var UNINITIALIZED = Symbol("uninitialized");
var NAMESPACE_SVG = "http://www.w3.org/2000/svg";
/**
* Reading a derived belonging to a now-destroyed effect may result in stale values
*/
function derived_inert() {
	console.warn(`https://svelte.dev/e/derived_inert`);
}
/**
* Hydration failed because the initial UI does not match what was rendered on the server. The error occurred near %location%
* @param {string | undefined | null} [location]
*/
function hydration_mismatch(location) {
	console.warn(`https://svelte.dev/e/hydration_mismatch`);
}
/**
* The `value` property of a `<select multiple>` element should be an array, but it received a non-array value. The selection will be kept as is.
*/
function select_multiple_invalid_value() {
	console.warn(`https://svelte.dev/e/select_multiple_invalid_value`);
}
/**
* A `<svelte:boundary>` `reset` function only resets the boundary the first time it is called
*/
function svelte_boundary_reset_noop() {
	console.warn(`https://svelte.dev/e/svelte_boundary_reset_noop`);
}
// ../../node_modules/svelte/src/internal/client/dom/hydration.js
/** @import { TemplateNode } from '#client' */
/**
* Use this variable to guard everything related to hydration code so it can be treeshaken out
* if the user doesn't use the `hydrate` method and these code paths are therefore not needed.
*/
var hydrating = false;
/** @param {boolean} value */
function set_hydrating(value) {
	hydrating = value;
}
/**
* The node that is currently being hydrated. This starts out as the first node inside the opening
* <!--[--> comment, and updates each time a component calls `$.child(...)` or `$.sibling(...)`.
* When entering a block (e.g. `{#if ...}`), `hydrate_node` is the block opening comment; by the
* time we leave the block it is the closing comment, which serves as the block's anchor.
* @type {TemplateNode}
*/
var hydrate_node;
/** @param {TemplateNode | null} node */
function set_hydrate_node(node) {
	if (node === null) {
		hydration_mismatch();
		throw HYDRATION_ERROR;
	}
	return hydrate_node = node;
}
function hydrate_next() {
	return set_hydrate_node(/* @__PURE__ */ get_next_sibling(hydrate_node));
}
/** @param {TemplateNode} node */
function reset(node) {
	if (!hydrating) return;
	if (/* @__PURE__ */ get_next_sibling(hydrate_node) !== null) {
		hydration_mismatch();
		throw HYDRATION_ERROR;
	}
	hydrate_node = node;
}
function next(count = 1) {
	if (hydrating) {
		var i = count;
		var node = hydrate_node;
		while (i--) node = /* @__PURE__ */ get_next_sibling(node);
		hydrate_node = node;
	}
}
/**
* Skips or removes (depending on {@link remove}) all nodes starting at `hydrate_node` up until the next hydration end comment
* @param {boolean} remove
*/
function skip_nodes(remove = true) {
	var depth = 0;
	var node = hydrate_node;
	while (true) {
		if (node_type(node) === 8) {
			var data = get_node_value(node) ?? "";
			if (data === "]") {
				if (depth === 0) return node;
				depth -= 1;
			} else if (data === "[" || data === "[!" || data.startsWith("[?") || data[0] === "[" && !isNaN(Number(data.slice(1)))) depth += 1;
		}
		var next = /* @__PURE__ */ get_next_sibling(node);
		if (remove) remove_node(node);
		node = next;
	}
}
/**
*
* @param {TemplateNode} node
*/
function read_hydration_instruction(node) {
	if (!node || node_type(node) !== 8) {
		hydration_mismatch();
		throw HYDRATION_ERROR;
	}
	return get_node_value(node) ?? "";
}
// ../../node_modules/svelte/src/internal/shared/utils.js
var is_array = Array.isArray;
var index_of = Array.prototype.indexOf;
var includes = Array.prototype.includes;
var array_from = Array.from;
var object_keys = Object.keys;
var define_property = Object.defineProperty;
var get_descriptor = Object.getOwnPropertyDescriptor;
var get_descriptors = Object.getOwnPropertyDescriptors;
var object_prototype = Object.prototype;
var array_prototype = Array.prototype;
var get_prototype_of = Object.getPrototypeOf;
var is_extensible = Object.isExtensible;
/**
* @param {any} thing
* @returns {thing is Function}
*/
function is_function(thing) {
	return typeof thing === "function";
}
var noop = () => {};
/** @param {Array<() => void>} arr */
function run_all(arr) {
	for (var i = 0; i < arr.length; i++) arr[i]();
}
/**
* TODO replace with Promise.withResolvers once supported widely enough
* @template [T=void]
*/
function deferred() {
	/** @type {(value: T) => void} */
	var resolve;
	/** @type {(reason: any) => void} */
	var reject;
	return {
		promise: new Promise((res, rej) => {
			resolve = res;
			reject = rej;
		}),
		resolve,
		reject
	};
}
// ../../node_modules/svelte/src/internal/client/error-handling.js
/** @import { Effect } from '#client' */
/** @import { Boundary } from './dom/blocks/boundary.js' */
/**
* @param {unknown} error
*/
function handle_error(error) {
	var effect = active_effect;
	if (effect === null) return error;
	if ((effect.f & 32768) === 0 && (effect.f & 4) === 0) throw error;
	invoke_error_boundary(error, effect);
}
/**
* @param {unknown} error
* @param {Effect | null} effect
*/
function invoke_error_boundary(error, effect) {
	if (error === HYDRATION_ERROR) throw error;
	if (effect !== null && (effect.f & 16384) !== 0) return;
	while (effect !== null) {
		if ((effect.f & 128) !== 0 && (effect.f & 33570816) === 0) {
			if ((effect.f & 32768) === 0) throw error;
			try {
				/** @type {Boundary} */ effect.b.error(error);
				return;
			} catch (e) {
				error = e;
			}
		}
		effect = effect.parent;
	}
	throw error;
}
// ../../node_modules/svelte/src/internal/shared/errors.js
/**
* `%name%(...)` can only be used during component initialisation
* @param {string} name
* @returns {never}
*/
function lifecycle_outside_component(name) {
	throw new Error(`https://svelte.dev/e/lifecycle_outside_component`);
}
// ../../node_modules/svelte/src/internal/client/errors.js
/**
* `%operation%` is not supported when rendering with a custom renderer
* @param {string} operation
* @returns {never}
*/
function custom_renderer_unsupported_operation(operation) {
	throw new Error(`https://svelte.dev/e/custom_renderer_unsupported_operation`);
}
/**
* Keyed each block has duplicate key `%value%` at indexes %a% and %b%
* @param {string} a
* @param {string} b
* @param {string | undefined | null} [value]
* @returns {never}
*/
function each_key_duplicate(a, b, value) {
	throw new Error(`https://svelte.dev/e/each_key_duplicate`);
}
/**
* `%rune%` cannot be used inside an effect cleanup function
* @param {string} rune
* @returns {never}
*/
function effect_in_teardown(rune) {
	throw new Error(`https://svelte.dev/e/effect_in_teardown`);
}
/**
* Effect cannot be created inside a `$derived` value that was not itself created inside an effect
* @returns {never}
*/
function effect_in_unowned_derived() {
	throw new Error(`https://svelte.dev/e/effect_in_unowned_derived`);
}
/**
* `%rune%` can only be used inside an effect (e.g. during component initialisation)
* @param {string} rune
* @returns {never}
*/
function effect_orphan(rune) {
	throw new Error(`https://svelte.dev/e/effect_orphan`);
}
/**
* Maximum update depth exceeded. This typically indicates that an effect reads and writes the same piece of state
* @returns {never}
*/
function effect_update_depth_exceeded() {
	throw new Error(`https://svelte.dev/e/effect_update_depth_exceeded`);
}
/**
* Failed to hydrate the application
* @returns {never}
*/
function hydration_failed() {
	throw new Error(`https://svelte.dev/e/hydration_failed`);
}
/**
* Svelte's DOM operations have not been initialized. This can happen if a bundler incorrectly removes side-effect-only imports. Check the `sideEffects` setting in your package.json
* @returns {never}
*/
function invalid_bundler_config() {
	throw new Error(`https://svelte.dev/e/invalid_bundler_config`);
}
/**
* Cannot do `bind:%key%={undefined}` when `%key%` has a fallback value
* @param {string} key
* @returns {never}
*/
function props_invalid_value(key) {
	throw new Error(`https://svelte.dev/e/props_invalid_value`);
}
/**
* Property descriptors defined on `$state` objects must contain `value` and always be `enumerable`, `configurable` and `writable`.
* @returns {never}
*/
function state_descriptors_fixed() {
	throw new Error(`https://svelte.dev/e/state_descriptors_fixed`);
}
/**
* Cannot set prototype of `$state` object
* @returns {never}
*/
function state_prototype_fixed() {
	throw new Error(`https://svelte.dev/e/state_prototype_fixed`);
}
/**
* Updating state inside `$derived(...)`, `$inspect(...)` or a template expression is forbidden. If the value should not be reactive, declare it without `$state`
* @returns {never}
*/
function state_unsafe_mutation() {
	throw new Error(`https://svelte.dev/e/state_unsafe_mutation`);
}
/**
* A `<svelte:boundary>` `reset` function cannot be called while an error is still being handled
* @returns {never}
*/
function svelte_boundary_reset_onerror() {
	throw new Error(`https://svelte.dev/e/svelte_boundary_reset_onerror`);
}
// ../../node_modules/svelte/src/internal/client/context.js
/** @import { ComponentContext, DevStackEntry, Effect } from '#client' */
/** @type {ComponentContext | null} */
var component_context = null;
/** @param {ComponentContext | null} context */
function set_component_context(context) {
	component_context = context;
}
/**
* @param {Record<string, unknown>} props
* @param {any} runes
* @param {Function} [fn]
* @returns {void}
*/
function push(props, runes = false, fn) {
	component_context = {
		p: component_context,
		i: false,
		c: null,
		e: null,
		s: props,
		x: null,
		r: active_effect,
		l: null
	};
}
/**
* @template {Record<string, any>} T
* @param {T} [component]
* @returns {T}
*/
function pop(component) {
	var context = component_context;
	var effects = context.e;
	if (effects !== null) {
		context.e = null;
		for (var fn of effects) create_user_effect(fn);
	}
	if (component !== void 0) context.x = component;
	context.i = true;
	component_context = context.p;
	return mark_as_component(component);
}
/**
* Add a symbol to the object (or create one if undefined) to mark it as a component so it isn't proxified.
* @param {any} component
*/
function mark_as_component(component = {}) {
	define_property(component, COMPONENT_SYMBOL, { value: true });
	return component;
}
/** @returns {boolean} */
function is_runes() {
	return true;
}
// ../../node_modules/svelte/src/internal/client/dom/task.js
/** @type {Array<() => void>} */
var micro_tasks = [];
function run_micro_tasks() {
	var tasks = micro_tasks;
	micro_tasks = [];
	run_all(tasks);
}
/**
* @param {() => void} fn
*/
function queue_micro_task(fn) {
	if (micro_tasks.length === 0 && !is_flushing_sync) {
		var tasks = micro_tasks;
		queueMicrotask(() => {
			if (tasks === micro_tasks) run_micro_tasks();
		});
	}
	micro_tasks.push(fn);
}
/**
* Synchronously run any queued tasks.
*/
function flush_tasks() {
	while (micro_tasks.length > 0) run_micro_tasks();
}
// ../../node_modules/svelte/src/internal/client/reactivity/equality.js
/** @import { Equals } from '#client' */
/** @type {Equals} */
function equals(value) {
	return value === this.v;
}
/**
* @param {unknown} a
* @param {unknown} b
* @returns {boolean}
*/
function safe_not_equal(a, b) {
	return a != a ? b == b : a !== b || a !== null && typeof a === "object" || typeof a === "function";
}
/** @type {Equals} */
function safe_equals(value) {
	return !safe_not_equal(value, this.v);
}
// ../../node_modules/svelte/src/internal/client/custom-renderer/state.js
/** @import { Renderer } from './types.js'; */
/**
* @type {Renderer<any> | null}
*/
var current_renderer = null;
// ../../node_modules/svelte/src/internal/client/reactivity/async.js
/** @import { Effect, Source, Value } from '#client' */
/** @import { Batch } from './batch.js' */
/**
* @param {Blocker[]} blockers
* @param {Array<() => any>} sync
* @param {Array<() => Promise<any>>} async
* @param {(values: Value[]) => any} fn
*/
function flatten(blockers, sync, async, fn) {
	fn(sync.map(is_runes() ? derived : derived_safe_equal));
}
/**
* The batch that `batch` was merged into, if any (transitively), else `batch` itself
* @param {Batch} batch
*/
function merge_target(batch) {
	while (batch.merged !== null) batch = batch.merged;
	return batch;
}
// ../../node_modules/svelte/src/internal/client/reactivity/status.js
/** @import { Derived, Signal } from '#client' */
var STATUS_MASK = ~(DIRTY | MAYBE_DIRTY | CLEAN);
/**
* @param {Signal} signal
* @param {number} status
*/
function set_signal_status(signal, status) {
	signal.f = signal.f & STATUS_MASK | status;
}
/**
* Set a derived's status to CLEAN or MAYBE_DIRTY based on its connection state.
* @param {Derived} derived
*/
function update_derived_status(derived) {
	if ((derived.f & 512) !== 0 || derived.edges === null) set_signal_status(derived, CLEAN);
	else set_signal_status(derived, MAYBE_DIRTY);
}
/**
* @template V
* @param {() => V} fn
* @returns {Derived<V>}
*/
/*#__NO_SIDE_EFFECTS__*/
function derived(fn) {
	var flags = 2 | DIRTY;
	if (active_effect !== null) active_effect.f |= EFFECT_PRESERVED;
	return {
		ctx: component_context,
		deps: null,
		dv: null,
		edges: null,
		effects: null,
		equals,
		f: flags,
		fn,
		reactions: null,
		rv: 0,
		v: UNINITIALIZED,
		wv: 0,
		parent: active_effect,
		ac: null
	};
}
var OBSOLETE = Symbol("obsolete");
/**
* @template V
* @param {() => V} fn
* @returns {Derived<V>}
*/
/*#__NO_SIDE_EFFECTS__*/
function user_derived(fn) {
	const d = /* @__PURE__ */ derived(fn);
	push_reaction_value(d);
	return d;
}
/**
* @template V
* @param {() => V} fn
* @returns {Derived<V>}
*/
/*#__NO_SIDE_EFFECTS__*/
function derived_safe_equal(fn) {
	const signal = /* @__PURE__ */ derived(fn);
	signal.equals = safe_equals;
	return signal;
}
/**
* @param {Derived} derived
* @returns {void}
*/
function destroy_derived_effects(derived) {
	var effects = derived.effects;
	if (effects !== null) {
		derived.effects = null;
		for (var i = 0; i < effects.length; i += 1) destroy_effect(effects[i]);
	}
}
/**
* @template T
* @param {Derived} derived
* @returns {T}
*/
function execute_derived(derived) {
	var prev_active_effect = active_effect;
	var parent = derived.parent;
	if (!is_destroying_effect && parent !== null && derived.v !== UNINITIALIZED && (parent.f & 24576) !== 0) {
		derived_inert();
		update_derived_status(derived);
		return derived.v;
	}
	set_active_effect(parent);
	try {
		destroy_derived_effects(derived);
		return update_reaction(derived);
	} finally {
		set_active_effect(prev_active_effect);
	}
}
/**
* Update the global state of a derived, adopting the active batch's run if its view has
* become the real world (e.g. because a fork was committed), or re-evaluating it otherwise.
* `signal` can be a source, too, which is cheaper than checking first (this is called for every dependency that
* is checked): only reactions ever get a dirty status, so `is_dirty` returns `false` for a source right away
* @param {Value} signal
* @returns {void}
*/
function update_derived(signal) {
	var derived = signal;
	if (!is_dirty(derived)) return;
	var records = view_batch?.records;
	var record = records?.get(derived);
	if (record !== void 0 && is_current(record.deps, record.dv)) {
		/** @type {Map<Reaction, BatchRecord>} */ records.delete(derived);
		promote_record(derived, record);
	} else execute_derived(derived);
}
/**
* The value of `derived` as the view of the world of the active batch sees it, with its version: an
* assigned value that holds, or a run of it whose versions are what the view holds — a record in the
* batch, or the derived itself (i.e. its global state) — or else a new run. Results are cached for the
* lifetime of the view (see `view_cache`), unless the derived is disconnected, in which case nothing
* would remove them from the cache when they become stale — they are only reused within one derived read,
* until the next explicit write (see `get_view_check`).
* @param {Derived} derived
* @returns {Derived | DerivedRecord | BatchValue}
*/
function get_view(derived) {
	var cache = view_cache;
	var entry = cache.get(derived);
	if (entry !== void 0) return entry;
	if (derived_checks !== null && (derived.f & 512) === 0) {
		entry = get_view_check(derived);
		if (entry !== void 0) return entry;
	}
	var checks_version = derived_checks_version;
	var batch = view_batch;
	var written = batch_values.get(derived);
	var held = written ?? derived;
	var assigned = written === void 0 ? (derived.f & ASSIGNED) !== 0 : written.assigned;
	var record = batch.get_record(derived);
	if (assigned && !changed_since((record ?? derived).deps, held.wv)) entry = held;
	else if (record !== void 0 && is_current(record.deps, record.dv)) entry = record;
	else if (written === void 0 && !assigned && derived.dv !== null && is_current(derived.deps, derived.dv)) entry = derived;
	else {
		execute_derived(derived);
		entry = batch.records?.get(derived) ?? derived;
	}
	if ((derived.f & 512) !== 0) cache.set(derived, entry);
	else if (derived_checks !== null) set_view_check(derived, entry, checks_version);
	return entry;
}
/**
* @param {Derived} derived
*/
function freeze_derived_effects(derived) {
	if (derived.effects === null) return;
	for (const e of derived.effects) if (e.teardown || (e.f & 0x8000000) !== 0) {
		e.teardown?.();
		abort_all(e);
		if (e.fn !== null) e.teardown = noop;
		remove_reactions(e);
		destroy_effect_children(e);
	}
}
/**
* @param {Derived} derived
*/
function unfreeze_derived_effects(derived) {
	if (derived.effects === null) return;
	for (const e of derived.effects) if (e.teardown && e.fn !== null) update_effect(e);
}
// ../../node_modules/svelte/src/internal/client/reactivity/sources.js
/** @import { Derived, Effect, Source, Value } from '#client' */
/** @type {Set<Effect>} */
var eager_effects = /* @__PURE__ */ new Set();
var eager_effects_deferred = 0;
/**
* @template V
* @param {V} v
* @param {Error | null} [stack]
* @returns {Source<V>}
*/
function source(v, stack) {
	return {
		f: 0,
		v,
		reactions: null,
		equals,
		rv: 0,
		wv: 0
	};
}
/**
* @template V
* @param {V} v
* @param {Error | null} [stack]
*/
/*#__NO_SIDE_EFFECTS__*/
function state(v, stack) {
	const s = source(v, stack);
	push_reaction_value(s);
	return s;
}
/**
* @template V
* @param {V} initial_value
* @param {boolean} [immutable]
* @returns {Source<V>}
*/
/*#__NO_SIDE_EFFECTS__*/
function mutable_source(initial_value, immutable = false, trackable = true) {
	const s = source(initial_value);
	if (!immutable) s.equals = safe_equals;
	return s;
}
/**
* Throws if `source` cannot be written to in the current reaction. Called by `set`, and by
* objects like `SvelteMap` that must check before changing data of their own — those then
* write the rest of their sources with `unchecked_set`, so that they either change
* entirely or not at all
* @param {Value} source
*/
function check_mutation(source) {
	if (active_reaction !== null && (!untracking || (active_reaction.f & 131072) !== 0) && is_runes() && (active_reaction.f & 4325394) !== 0 && (current_sources === null || !current_sources.has(source))) state_unsafe_mutation();
}
/**
* @template V
* @param {Value<V>} source
* @param {V} value
* @param {boolean} [should_proxy]
* @returns {V}
*/
function set(source, value, should_proxy = false) {
	check_mutation(source);
	return unchecked_set(source, value, should_proxy);
}
/**
* Like `set`, but without `check_mutation`. Only use this after checking a source that
* belongs to the same object (such as its version)
* TOOD 6.0 many calls to `unchecked_set` could be `internal_set`, once we
* get rid of `legacy_updates`
* @template V
* @param {Value<V>} source
* @param {V} value
* @param {boolean} [should_proxy]
* @returns {V}
*/
function unchecked_set(source, value, should_proxy = false) {
	return internal_set(source, should_proxy ? proxy(value) : value, legacy_updates);
}
/**
* @template V
* @param {Value<V>} source
* @param {V} value
* @param {Effect[] | null} [updated_during_traversal]
* @returns {V}
*/
function internal_set(source, value, updated_during_traversal = null) {
	var same = source.equals(value) && (source.f & 8388608) === 0;
	var entry = batch_values?.get(source);
	if (!same || entry !== void 0 && (entry.e || !source.equals.call(entry, value))) {
		var batch = Batch.ensure();
		if ((source.f & 67110914) === 2050) execute_derived(source);
		batch.capture(source, value, same, false, updated_during_traversal);
		if (is_runes() && active_effect !== null && (active_effect.f & 1024) !== 0 && (active_effect.f & 96) === 0) {
			if (untracked_writes === null) set_untracked_writes([source]);
			else untracked_writes.push(source);
		}
	} else if (is_destroying_effect) teardown_write(source);
	return value;
}
function flush_eager_effects() {
	in_real_world(run_eager_effects);
}
function run_eager_effects() {
	for (const effect of eager_effects) {
		if ((effect.f & 1024) !== 0) set_signal_status(effect, MAYBE_DIRTY);
		let dirty;
		try {
			dirty = is_dirty(effect);
		} catch {
			dirty = true;
		}
		if (dirty) update_effect(effect);
	}
	eager_effects.clear();
}
/**
* Like `increment`, but without `check_mutation` — see `unchecked_set`
* @param {Source<number>} source
*/
function unchecked_increment(source) {
	unchecked_set(source, source.v + 1);
}
// ../../node_modules/svelte/src/internal/client/reactivity/batch.js
/** @import { Fork } from 'svelte' */
/** @import { BatchRecord, BatchValue, Derived, DerivedRecord, Effect, Reaction, Source, Value } from '#client' */
/** @import { Boundary } from '../dom/blocks/boundary.js' */
/** @type {Batch | null} */
var first_batch = null;
/** @type {Batch | null} */
var last_batch = null;
/** @type {Batch | null} */
var current_batch = null;
/**
* The batch currently being processed (see `#process`)
* @type {Batch | null}
*/
var processing_batch = null;
/**
* @typedef {Object} TeardownContext
* @property {Map<Value, BatchValue>} reverted_values What teardowns see instead of the values sources hold: the values
* from before the writes that caused the teardowns (the `previous` of the batch being processed, see `flush`). For
* block effects that re-run right away because of a user effect's writes, also the writes of the effects that ran
* before it in the same commit, which apply (see `flush_queued_effects`)
* @property {Map<Derived, BatchValue>} derived_cache The values of deriveds in this view (see `runtime.js#teardown_view`),
* until it changes
* @property {TeardownContext | null} parent The context to restore after a nested flush or eager block
*/
/**
* Effect teardowns revert the writes that caused them (see `runtime.js#teardown_view`).
* (A teardown outside of a flush reverts nothing, but gets a context to cache its deriveds in, for as long as it
* runs — see `execute_effect_teardown`)
* @type {TeardownContext | null}
*/
var teardown_context = null;
/** @param {TeardownContext | null} context */
function set_teardown_context(context) {
	teardown_context = context;
}
/** @param {Map<Value, BatchValue>} [values] */
function push_teardown_context(values) {
	var context = teardown_context = {
		reverted_values: new Map(teardown_context?.reverted_values),
		derived_cache: /* @__PURE__ */ new Map(),
		parent: teardown_context
	};
	for (const [source, value] of values ?? []) context.reverted_values.set(source, value);
	return context;
}
/**
* A write in a teardown remains visible after returning to an enclosing teardown view,
* and the deriveds that teardowns evaluated may depend on it
* @param {Value} source
*/
function teardown_write(source) {
	for (var context = teardown_context; context !== null; context = context.parent) {
		context.reverted_values.delete(source);
		context.derived_cache.clear();
	}
}
/**
* When time travelling (i.e. working in one batch, while other batches
* still have ongoing work), we ignore the real values of affected
* signals in favour of their values within the batch — along with their
* versions: the batch's writes, and the values from before the writes of
* other batches, which its view of the world undoes (see `activate`).
* `null` means that the real world (i.e. the latest values) applies.
* Doesn't contain computed deriveds, these are in {@link view_cache}.
* @type {Map<Value, BatchValue> | null}
*/
var batch_values = null;
/**
* The values of deriveds in the active view of the world, for as long as it is active (see `get_view`):
* a record of a run (in which case `e` tells whether its value is an error), the derived itself if its
* global state applies, or the write to it that holds (an assignment). Exists whenever `batch_values` does
* @type {Map<Derived, Derived | DerivedRecord | BatchValue> | null}
*/
var view_cache = null;
/**
* The batch whose view of the world is active (see `activate`). Block and async
* effects that run while it is processed, and deriveds evaluated with values
* that are not the latest, are recorded in this batch
* @type {Batch | null}
*/
var view_batch = null;
/** @type {Effect | null} */
var last_scheduled_effect = null;
/**
* Batches whose view of the world changed because another batch committed, and that
* therefore need to be processed again once the current flush is done (see `#commit`)
* @type {Set<Batch>}
*/
var rebases = /* @__PURE__ */ new Set();
var is_flushing_sync = false;
/**
* During traversal, this is an array. Newly created effects are (if not immediately
* executed) pushed to this array, rather than going through the scheduling
* rigamarole that would cause another turn of the flush loop.
* @type {Effect[] | null}
*/
var collected_effects = null;
/**
* An array of effects that are marked during traversal as a result of a `set`
* (not `internal_set`) call. These will be added to the next batch and
* trigger another `batch.process()`
* @type {Effect[] | null}
* @deprecated when we get rid of legacy mode and stores, we can get rid of this
*/
var legacy_updates = null;
var flush_count = 0;
/**
* A set of signals we have already seen while traversing in `batch.mark`.
* Not always set to balance the common case of sources only having a couple
* of (transitive) dependencies (where always creating a Set would be bad for perf)
* with the edge case of extremely deep or wide dependency arrays with cycles.
* @type {Set<any> | null}
*/
var seen = null;
/** Number of transitive dependencies, see {@link seen} for more info */
var count_deps = 0;
var uid = 1;
/** @type {number | null} */
var last_processed = null;
/**
* Monotonically increasing stamp for each `#resolve`/`#traverse` pass. Stored in `effect.wv`
* on `BRANCH_EFFECT` and `ROOT_EFFECT` nodes instead of mutating `CLEAN`, so skipped, detached,
* inert, or erroring branches can never leak stale markers to subsequent passes.
*/
var traversal_version = 0;
/**
* Stacks of active `#traverse` passes (`active_version_stack` is strictly increasing),
* so a nested `ROOT_EFFECT` detached mid-traversal — including during a re-entrant
* `flushSync` — is enqueued onto every enclosing pass that still has pending work in it.
*
* TODO once non-async mode is removed and `flushSync` is a no-op during traversal,
* re-entrant `#traverse` can't happen: replace both stacks and the loop in
* `enqueue_detached_root` with a single `active_roots` variable and
* `if (active_roots !== null && effect.wv === traversal_version) active_roots.push(effect)`.
* @type {Effect[][]}
*/
var active_roots_stack = [];
/** @type {number[]} */
var active_version_stack = [];
/**
* If `effect` is a nested `ROOT_EFFECT` that was marked for one or more active traversal
* passes, append it to each matching pass's root list so it still gets traversed after
* being detached from its parent.
* @param {Effect} effect
*/
function enqueue_detached_root(effect) {
	for (let i = active_version_stack.length - 1; i >= 0; i--) if (effect.wv >= active_version_stack[i]) active_roots_stack[i].push(effect);
}
var Batch = class Batch {
	id = uid++;
	/** True as soon as `#process` was called */
	started = false;
	linked = true;
	/** @type {Batch | null} */
	prev = null;
	/** @type {Batch | null} */
	next = null;
	/** @type {Map<Effect, ReturnType<typeof deferred<any>>>} */
	async_deriveds = /* @__PURE__ */ new Map();
	/**
	* The current values (and their versions) of any sources that are updated in this batch,
	* including deriveds that were overridden via assignment — until it commits them (see `#commit`).
	* Its keys are those of `this.previous`, plus the sources this batch gave their first value. `e` says whether
	* the value is an error
	* @type {Map<Value, BatchValue>}
	*/
	current = /* @__PURE__ */ new Map();
	/**
	* The values (and their versions) of any sources that are updated in this batch _before_ those updates took place.
	* For a derived, `assigned` says whether its value before was assigned, too (otherwise it was computed).
	* A source that this batch gave its first value (e.g. an async expression that resolved for the first time) has
	* no entry: there's no value from before it, so other views can't undo the write, and teardowns don't revert it.
	* @type {Map<Value, BatchValue>}
	*/
	previous = /* @__PURE__ */ new Map();
	/**
	* Results of reactions that belong to this batch rather than to the real world:
	* deriveds evaluated in this batch's view of the world with values that are not the
	* latest ones, and block/async effects that ran while this batch was processed.
	* Effect records become global state when the batch commits (see `promote_record`)
	* @type {Map<Reaction, BatchRecord> | null}
	*/
	records = null;
	/**
	* Earlier batches whose changes are part of this batch's view of the world, because
	* they intersect with it (this batch will be merged into them, see `#merge`)
	* @type {Batch[]}
	*/
	folded = [];
	/**
	* When the batch is committed (and the DOM is updated), we need to remove old branches
	* and append new ones by calling the functions added inside (if/each/key/etc) blocks.
	* Each callback maps to the writes that apply in the teardowns it causes, if it was added
	* while block effects re-ran eagerly (see `eager_block_writes`)
	* @type {Map<(batch: Batch) => void, Map<Value, BatchValue> | null> | null}
	*/
	#commit_callbacks = null;
	/**
	* If a fork is discarded, we need to destroy any effects that are no longer needed
	* (see `#commit_callbacks`)
	* @type {Map<(batch: Batch) => void, Map<Value, BatchValue> | null> | null}
	*/
	#discard_callbacks = null;
	/**
	* Async effects that are currently in flight
	* @type {Map<Effect, number>}
	*/
	#pending = /* @__PURE__ */ new Map();
	/**
	* Effects whose async work settled, waiting to be removed from `#pending`
	* when this batch starts processing (so another batch flushing first doesn't
	* treat this batch's boundary work as rendered before it flushes)
	* @type {Effect[]}
	*/
	#decremented = [];
	/**
	* A deferred that resolves when the batch is committed, used with `settled()`
	* TODO replace with Promise.withResolvers once supported widely enough
	* @type {{ promise: Promise<void>, resolve: (value?: any) => void, reject: (reason: unknown) => void } | null}
	*/
	#deferred = null;
	/**
	* Effects to (re-)validate when this batch is processed next, and their status (DIRTY or MAYBE_DIRTY):
	* those that were scheduled while it wasn't being processed (see {@link schedule}), and those whose run
	* was deferred because it has pending work (see `#defer_effects`)
	* @type {Map<Effect, number>}
	*/
	#unprocessed = /* @__PURE__ */ new Map();
	/**
	* Effects that were scheduled in this batch but not yet 'resolved' into the
	* root effects that need to be flushed. Resolving — the upwards traversal that
	* stamps ancestor branches/roots with the pass's `traversal_version` (see `#resolve`) —
	* is deferred until the batch is processed.
	* May contain duplicates — deduplication happens during resolving
	* @type {Effect[]}
	*/
	#scheduled = [];
	/**
	* Branches that still exist, but will be destroyed when this batch
	* is committed — we skip over these during `#process`
	* @type {Set<Effect>}
	*/
	#skipped_branches = /* @__PURE__ */ new Set();
	/**
	* Branches that this batch selected (see `unskip_effect`). A branch that is offscreen until
	* it is committed (see `EFFECT_OFFSCREEN`) only exists in the views of the batches that selected it
	* @type {Set<Effect>}
	*/
	#unskipped_branches = /* @__PURE__ */ new Set();
	is_fork = false;
	/**
	* The batch that this one was merged into, if any (see `#merge`). Its async work that is still in flight
	* continues as part of that one
	* @type {Batch | null}
	*/
	merged = null;
	/**
	* Batches whose runs this batch aborted. Merge into them before waiting for pending work.
	* Requests belong to this batch because a synchronous derived can abort outside traversal,
	* before an unrelated batch is processed (e.g. a fork being committed).
	* @type {Set<Batch>}
	*/
	merge_requests = /* @__PURE__ */ new Set();
	#committed = false;
	#decrement_queued = false;
	constructor() {
		if (last_batch === null) first_batch = last_batch = this;
		else {
			last_batch.next = this;
			this.prev = last_batch;
		}
		last_batch = this;
	}
	#is_deferred() {
		return false;
	}
	/**
	* Whether `effect` is a branch that this batch skips, or that only exists offscreen for other batches
	* @param {Effect} effect
	*/
	#skips(effect) {
		return this.#skipped_branches.has(effect) || (effect.f & 33554432) !== 0 && !this.#unskipped_branches.has(effect);
	}
	/**
	* Whether `effect` is inside a branch that this batch skips, i.e. doesn't exist in its view of the world
	* @param {Effect} effect
	*/
	is_skipped(effect) {
		for (var e = effect; e !== null; e = e.parent) if (this.#skips(e)) return true;
		return false;
	}
	/**
	* Whether async work in `effect` holds up this batch — or, with `root`, the boundary whose content `root` is.
	* It doesn't if the effect is inside a branch that this batch skips (the branch is going to be destroyed),
	* or inside a boundary that is pending (which shows its pending snippet in the meantime).
	* Unlike a skipped branch, the content of a pending boundary does exist in the view of the batch: its
	* effects are still re-validated (see `#revalidate`), they just don't keep the batch from committing
	* @param {Effect} effect
	* @param {Effect | null} [root]
	*/
	is_blocked_by(effect, root = null) {
		return false;
	}
	/**
	* Whether `root` (a boundary's `#main_effect`) exists and has no blocking pending async work in this batch's view
	* @param {Effect} root
	*/
	is_boundary_ready(root) {
		return true;
	}
	/**
	* @param {Effect} effect
	*/
	skip_effect(effect) {
		this.#skipped_branches.add(effect);
		this.#unskipped_branches.delete(effect);
	}
	/**
	* @param {Effect} effect
	*/
	unskip_effect(effect) {
		if (this.#skipped_branches.delete(effect) || !this.#unskipped_branches.has(effect) && ((effect.f & 33554432) !== 0 || this.folded.some((batch) => batch.#skipped_branches.has(effect)))) this.revalidate_branch(effect);
		this.#unskipped_branches.add(effect);
	}
	/**
	* Sync mode only (remove once non-async mode is removed)
	*/
	get has_skipped_branches() {
		return this.#skipped_branches.size > 0;
	}
	/**
	* Like `unskip_effect`, for a branch that was just created offscreen while this batch is processed.
	* Its effects ran in this batch's view of the world when they were created, so there's nothing to re-validate
	* TODO can we skip revalidation in `unskip_effect` in more cases, by detecting whether things changed
	* inside a branch while it was skipped?
	* @param {Effect} effect
	*/
	unskip_new_effect(effect) {
		this.#unskipped_branches.add(effect);
	}
	/**
	* @param {Effect} effect
	*/
	revalidate_branch(effect) {
		for (var e = effect.first; e !== null; e = e.next) {
			var flags = e.f;
			if ((flags & 24576) === 0 && !this.#skips(e)) {
				if ((flags & 131168) === 0 && e.fn !== null) this.schedule(e, MAYBE_DIRTY);
				this.revalidate_branch(e);
			}
		}
	}
	/**
	* Convert the effects that were scheduled in this batch into the root effects
	* that need to be traversed, stamping the path to each effect with `version`
	* (in `wv` on ancestor branches/roots) so that the traversal can find them.
	* Because stamps are scoped to a single traversal pass, skipped, detached,
	* inert, or erroring branches can never leak markers to later passes.
	* @param {number} version
	* @returns {Effect[]}
	*/
	#resolve(version) {
		/** @type {Effect[]} */
		var roots = [];
		for (const effect of this.#scheduled) {
			if ((effect.f & 24576) !== 0 || (effect.f & 6144) === 0) continue;
			var e = effect;
			var covered = false;
			while (e.parent !== null) {
				e = e.parent;
				if ((e.f & 96) !== 0) {
					if (e.wv === version) {
						covered = true;
						break;
					}
					e.wv = version;
				}
			}
			if (!covered) roots.push(e);
		}
		this.#scheduled = [];
		return roots;
	}
	#process() {
		/** @type {Batch | null} */
		var batch = this;
		while (batch !== null) batch = batch.#process_step();
	}
	/**
	* Processes this batch and returns the batch that needs to be processed next, if any
	* @returns {Batch | null}
	*/
	#process_step() {
		current_batch = processing_batch = this;
		if (this.#decremented.length > 0) {
			for (const effect of this.#decremented) {
				var count = this.#pending.get(effect) ?? 0;
				if (count <= 1) this.#pending.delete(effect);
				else this.#pending.set(effect, count - 1);
			}
			this.#decremented.length = 0;
		}
		teardown_context?.derived_cache.clear();
		this.started = true;
		last_processed = this.id;
		if (this.#unprocessed.size > 0) {
			for (const [e, status] of this.#unprocessed) this.#add(e, status);
			this.#unprocessed.clear();
		}
		this.activate();
		/** @type {Effect[]} */
		var effects = collected_effects = [];
		/** @type {Effect[]} */
		var render_effects = [];
		/**
		* @type {Effect[]}
		* @deprecated when we get rid of legacy mode and stores, we can get rid of this
		*/
		var updates = legacy_updates = [];
		var first_version = traversal_version + 1;
		while (this.#scheduled.length > 0) {
			if (flush_count++ > 1e3) {
				this.#unlink();
				infinite_loop_guard();
			}
			var version = ++traversal_version;
			var roots = this.#resolve(version);
			active_roots_stack.push(roots);
			active_version_stack.push(version);
			try {
				for (let i = 0; i < roots.length; i++) {
					var root = roots[i];
					if ((root.f & 16384) !== 0) continue;
					this.#traverse(root, effects, render_effects, version);
				}
			} catch (e) {
				const is_deferred = this.#is_deferred();
				if (is_deferred) {
					this.#defer_effects(render_effects);
					this.#defer_effects(effects);
					this.#defer_effects(this.#scheduled);
					this.#defer_effects(updates);
				} else {
					for (const effect of this.#scheduled) set_signal_status(effect, CLEAN);
					for (const effect of updates) set_signal_status(effect, CLEAN);
				}
				this.#scheduled = [];
				for (const root of roots) reset_branch(root, 0);
				if (!is_deferred) this.discard();
				throw e;
			} finally {
				active_roots_stack.pop();
				active_version_stack.pop();
			}
			if (this.#scheduled.length > 0) {
				for (const effect of render_effects) this.#scheduled.push(effect);
				for (const effect of effects) this.#scheduled.push(effect);
				render_effects.length = 0;
				effects.length = 0;
			}
		}
		current_batch = null;
		if (updates.length > 0) {
			var batch = Batch.ensure();
			for (const e of updates) if ((e.f & 1024) === 0) batch.schedule(e, MAYBE_DIRTY);
		}
		collected_effects = null;
		legacy_updates = null;
		if (this.merge_requests.size > 0) {
			const sorted = Array.from(this.merge_requests, merge_target).filter((batch) => batch !== this && batch.linked && !batch.is_fork).sort((a, b) => a.id - b.id);
			this.merge_requests.clear();
			if (sorted.length > 0) {
				this.#defer_effects(render_effects);
				this.#defer_effects(effects);
				/** @type {Batch} */
				var target = this;
				var i = sorted.length;
				while (i--) {
					var earlier = sorted[i];
					if (earlier === target) continue;
					earlier.#merge(target);
					target = earlier;
				}
				return target;
			}
		}
		if (this.#is_deferred()) {
			this.#defer_effects(render_effects);
			this.#defer_effects(effects);
			for (const e of this.#skipped_branches) reset_branch(e, first_version);
			if (updates.length > 0) return current_batch;
			return null;
		}
		const earlier_batch = this.#find_earlier_batch();
		if (earlier_batch) {
			this.#defer_effects(render_effects);
			this.#defer_effects(effects);
			earlier_batch.#merge(this);
			return earlier_batch;
		}
		this.#release_records(true);
		this.#run_callbacks(this.#commit_callbacks);
		var was_flushing_effects = is_flushing_effects;
		var previous_captured_writes = captured_writes;
		try {
			is_flushing_effects = true;
			flush_queued_effects(effects, flush_queued_effects(render_effects));
		} finally {
			is_flushing_effects = was_flushing_effects;
			captured_writes = previous_captured_writes;
		}
		this.#deferred?.resolve();
		var next_batch = current_batch;
		if (this.#pending.size === 0 && (this.#scheduled.length === 0 || next_batch !== null)) this.#unlink();
		if (next_batch !== null) {
			if (teardown_context !== null) {
				for (const [source, snapshot] of teardown_context.reverted_values) if (next_batch.previous.get(source)?.wv !== snapshot.wv) teardown_context.reverted_values.delete(source);
			}
		}
		return next_batch;
	}
	/**
	* Schedule the reactions that (transitively) depend on `sources` for re-validation in this batch.
	* They are marked MAYBE_DIRTY, which means that they are only re-run if the exact versions
	* of their dependencies differ from the ones they last saw (in this batch's view of the world)
	* @param {Iterable<Source>} sources
	*/
	#revalidate(sources) {}
	/**
	* Traverse the effect tree, executing effects or stashing
	* them for later execution as appropriate
	* @param {Effect} root
	* @param {Effect[]} effects
	* @param {Effect[]} render_effects
	* @param {number} version
	*/
	#traverse(root, effects, render_effects, version) {
		root.wv = version - 1;
		var effect = root.first;
		while (effect !== null) {
			var flags = effect.f;
			var is_branch = (flags & 96) !== 0;
			if (!(is_branch && effect.wv < version || (flags & 139264) !== 0 || this.#skips(effect)) && effect.fn !== null) {
				if (is_branch) {
					if ((flags & 64) !== 0) effect.wv = version - 1;
				} else if ((flags & 4) !== 0) effects.push(effect);
				else if (is_dirty(effect)) update_effect(effect);
				var child = effect.first;
				if (child !== null) {
					effect = child;
					continue;
				}
			}
			while (effect !== null) {
				var next = effect.next;
				if (next !== null) {
					effect = next;
					break;
				}
				effect = effect.parent;
			}
		}
	}
	#find_earlier_batch() {
		for (var batch = this.prev; batch !== null; batch = batch.prev) if (!batch.is_fork && this.#intersects(batch)) return batch;
		return null;
	}
	/** @param {Batch} batch */
	#intersects(batch) {
		for (const source of this.current.keys()) if (batch.current.has(source)) return true;
		return false;
	}
	/**
	* Take over the writes of a later batch that depends on this one, because it finished first
	* or aborted one of this batch's runs.
	* Values it produced (async results, deriveds) remain valid; block effects select their
	* branches again for this batch, if needed (their selections are keyed by batch)
	* @param {Batch} batch
	*/
	#merge(batch) {
		for (const target of batch.merge_requests) this.merge_requests.add(target);
		batch.merge_requests.clear();
		for (const [source, entry] of batch.current) {
			if (!this.previous.has(source)) {
				const previous = batch.previous.get(source);
				if (previous) this.previous.set(source, previous);
			}
			this.current.set(source, entry);
		}
		for (const [effect, deferred] of batch.async_deriveds) {
			const d = this.async_deriveds.get(effect);
			if (d && d !== deferred) deferred.promise.then(d.resolve, d.reject);
			this.async_deriveds.set(effect, deferred);
		}
		for (const [reaction, record] of batch.records ?? []) if ((reaction.f & 16) === 0) {
			var replaced = this.records?.get(reaction);
			(this.records ??= /* @__PURE__ */ new Map()).set(reaction, record);
			batch.records?.delete(reaction);
			abort_record(reaction, replaced);
		}
		batch.async_deriveds.clear();
		if (batch.#pending.size > 0) {
			for (const [effect, count] of batch.#pending) this.#pending.set(effect, (this.#pending.get(effect) ?? 0) + count);
			batch.#pending.clear();
		}
		if (batch.#decremented.length > 0) {
			for (const effect of batch.#decremented) this.#decremented.push(effect);
			batch.#decremented.length = 0;
		}
		if (batch.#unprocessed.size > 0) {
			for (const [effect, status] of batch.#unprocessed) this.#add_dirty_effect(effect, status);
			batch.#unprocessed.clear();
		}
		const discard = () => batch.discard();
		this.oncommit(discard);
		this.ondiscard(discard);
		batch.merged = this;
		batch.#unlink();
	}
	/**
	* Note that `effect` needs to be (re-)validated, without downgrading a DIRTY effect to MAYBE_DIRTY
	* @param {Effect} effect
	* @param {number} status DIRTY or MAYBE_DIRTY
	*/
	#add_dirty_effect(effect, status) {
		if (status === 2048 || this.#unprocessed.get(effect) !== 2048) this.#unprocessed.set(effect, status);
	}
	/**
	* @param {Effect[]} effects
	*/
	#defer_effects(effects) {
		for (var i = 0; i < effects.length; i += 1) {
			var effect = effects[i];
			var status = effect.f & (DIRTY | MAYBE_DIRTY);
			if (status !== 0) {
				this.#add_dirty_effect(effect, effect.dv === null ? MAYBE_DIRTY : status);
				set_signal_status(effect, CLEAN);
			}
		}
	}
	/**
	* Associate a change to a given source with the current
	* batch, noting its previous and current values (and versions).
	* The source itself is only updated if this is its latest value, i.e. unless this
	* is a fork (whose writes only exist in its own view of the world) or a later batch
	* already wrote to it (e.g. because an async expression resolved in an earlier batch).
	* @param {Value} source
	* @param {any} value
	* @param {boolean} same whether the value equals the real one (it can, if this batch sees another one, see
	* `internal_set`) — in which case the source isn't updated, and the value gets the same version
	* @param {boolean} [error] whether the value is an error (thrown when read, see `runtime.js#get`)
	* @param {Effect[] | null} [updated_during_traversal]
	*/
	capture(source, value, same, error = false, updated_during_traversal = null) {
		var previous = this.previous.get(source);
		var later = later_writer(this, source);
		if (previous === void 0) {
			previous = later?.previous.get(source);
			if (previous === void 0 && (source.v !== UNINITIALIZED || (source.f & 4194306) === 0)) previous = {
				v: source.v,
				wv: source.wv,
				e: (source.f & ERROR_VALUE) !== 0,
				assigned: (source.f & ASSIGNED) !== 0
			};
			if (previous !== void 0) this.previous.set(source, previous);
		}
		if (is_destroying_effect) teardown_write(source);
		else if (previous !== void 0) {
			teardown_context?.reverted_values.set(source, previous);
			teardown_context?.derived_cache.clear();
		}
		/** @type {BatchValue} */
		var entry = {
			v: value,
			wv: same ? source.wv : increment_write_version(),
			e: error,
			assigned: (source.f & 2) !== 0,
			async: (source.f & ASYNC) !== 0
		};
		this.current.set(source, entry);
		if (is_flushing_effects) (captured_writes ??= /* @__PURE__ */ new Set()).add(source);
		batch_values?.set(source, entry);
		if (same) invalidate_derived_checks();
		view_cache?.delete(source);
		if (!this.is_fork && later !== null) later.previous.set(source, entry);
		if (!this.is_fork && !same && later === null) apply(source, entry);
		if (!same) {
			seen = null;
			count_deps = 0;
			this.mark(source, DIRTY, updated_during_traversal);
			seen = null;
			if (eager_effects_used && eager_effects.size > 0 && eager_effects_deferred === 0) flush_eager_effects();
		}
	}
	deactivate() {
		current_batch = processing_batch = batch_values = view_cache = view_batch = null;
	}
	flush() {
		var context = push_teardown_context(this.previous);
		try {
			this.#process();
			if (rebases.size > 0) for (const batch of rebases) {
				rebases.delete(batch);
				if (batch.linked && !batch.#decrement_queued) batch.#process();
			}
		} finally {
			flush_count = 0;
			last_scheduled_effect = null;
			collected_effects = null;
			legacy_updates = null;
			teardown_context = context.parent;
			this.deactivate();
		}
	}
	discard() {
		this.#run_callbacks(this.#discard_callbacks);
		for (const deferred of this.async_deriveds.values()) deferred.reject(OBSOLETE);
		this.#unlink();
		this.#deferred?.resolve();
	}
	#commit() {}
	/**
	* Make this batch's writes the real world, part of every other batch's view (see `#commit`).
	* If it has pending work it stays linked, coming first from now on (see `#move_to_front`)
	*/
	commit_writes() {}
	/**
	* @param {Effect} effect
	*/
	increment(effect) {}
	/**
	* @param {Effect} effect
	*/
	decrement(effect) {}
	/** @param {(batch: Batch) => void} fn */
	oncommit(fn) {
		(this.#commit_callbacks ??= /* @__PURE__ */ new Map()).set(fn, eager_block_writes?.size ? eager_block_writes : null);
	}
	/** @param {(batch: Batch) => void} fn */
	ondiscard(fn) {
		(this.#discard_callbacks ??= /* @__PURE__ */ new Map()).set(fn, eager_block_writes?.size ? eager_block_writes : null);
	}
	/**
	* Runs the commit/discard callbacks.
	* A callback that was added while block effects re-ran eagerly detaches the branches that such a run
	* deselected (see `flush_queued_effects`). The teardowns it causes see the writes that applied in the
	* run's view, like they would have during the run: of the values that the current teardown context
	* reverts, the writes of the effects that ran before the one whose writes caused the run are restored.
	* Callbacks run untracked, because a batch can commit while an effect runs (e.g. one that calls `flushSync`)
	* @param {Map<(batch: Batch) => void, Map<Value, BatchValue> | null> | null} callbacks
	*/
	#run_callbacks(callbacks) {
		if (callbacks === null || callbacks.size === 0) return;
		untrack(() => {
			for (const [fn, writes] of callbacks) {
				if (writes === null) {
					fn(this);
					continue;
				}
				var context = push_teardown_context();
				for (const [source, write] of writes) if (context.reverted_values.has(source)) context.reverted_values.set(source, write);
				try {
					fn(this);
				} finally {
					teardown_context = context.parent;
				}
			}
		});
		callbacks.clear();
	}
	settled() {
		return (this.#deferred ??= deferred()).promise;
	}
	static ensure() {
		if (current_batch === null) {
			const batch = current_batch = new Batch();
			if (processing_batch === null && !is_flushing_sync) queue_micro_task(() => {
				if (!batch.started) batch.flush();
			});
		}
		return current_batch;
	}
	/**
	* Make this the current batch, and its view of the world the active one
	*/
	activate() {
		current_batch = this;
		view_batch = this;
		if (last_processed !== this.id) last_processed = null;
		batch_values = view_cache = null;
	}
	/**
	* The record of `reaction` in this batch's view of the world, i.e. that of this batch
	* or of the (earlier) batches whose changes it includes, if any
	* @param {Reaction} reaction
	* @returns {BatchRecord | undefined}
	*/
	get_record(reaction) {
		var record = this.records?.get(reaction);
		var i = this.folded.length;
		while (record === void 0 && i--) record = this.folded[i].records?.get(reaction);
		return record;
	}
	/**
	* @param {Value} signal
	* @param {number} status should be DIRTY or MAYBE_DIRTY
	* @param {Effect[] | null} [updated_during_traversal]
	* @returns {void}
	*/
	mark(signal, status, updated_during_traversal = null) {
		var reactions = signal.reactions;
		if (reactions === null) return;
		var runes = is_runes();
		var length = reactions.length;
		count_deps += length;
		if (count_deps > 1e5 && seen === null) seen = /* @__PURE__ */ new Set();
		if (seen !== null) {
			if (seen.has(signal)) return;
			seen.add(signal);
		}
		for (var i = 0; i < length; i++) {
			var reaction = reactions[i];
			var flags = reaction.f;
			if (!runes && reaction === active_effect) continue;
			var not_dirty = (flags & DIRTY) === 0;
			if (eager_effects_used && (flags & 131072) !== 0) {
				if (!this.is_fork) {
					if (not_dirty) set_signal_status(reaction, status);
					eager_effects.add(reaction);
				}
			} else if ((flags & 2) !== 0) {
				if (not_dirty) set_signal_status(reaction, status);
				var derived = reaction;
				view_cache?.delete(derived);
				this.mark(derived, MAYBE_DIRTY, updated_during_traversal);
			} else if (not_dirty) {
				var effect = reaction;
				if ((flags & 16) !== 0 && eager_block_effects !== null) {
					set_signal_status(effect, status);
					eager_block_effects.add(effect);
				}
				if (updated_during_traversal !== null) {
					set_signal_status(effect, status);
					updated_during_traversal.push(effect);
				} else this.schedule(effect, status);
			}
		}
	}
	/**
	* Schedule `effect` to be (re-)validated when this batch is processed.
	* @param {Effect} effect
	* @param {number} status DIRTY or MAYBE_DIRTY
	*/
	schedule(effect, status) {
		last_scheduled_effect = effect;
		if (processing_batch === this || !this.started && !this.is_fork && effect === active_reaction) {
			this.#add(effect, status);
			return;
		}
		if (!this.started && !this.is_fork && this.prev === null && this.next === null && view_batch === null) {
			this.#add(effect, status);
			return;
		}
		if ((effect.f & 2097152) === 0) status = MAYBE_DIRTY;
		this.#add_dirty_effect(effect, status);
	}
	/**
	* @param {Effect} effect
	* @param {number} status
	*/
	#add(effect, status) {
		if ((effect.f & 2048) === 0) set_signal_status(effect, status);
		this.#scheduled.push(effect);
	}
	/** @param {boolean} commit whether the effects' runs become global state */
	#release_records(commit = false) {
		var records = this.records;
		if (records === null) return;
		this.records = null;
		for (const [reaction, record] of records) {
			if ((reaction.f & 16386) === 0) {
				var replaced = (reaction.f & 4194304) !== 0 && is_outdated(record) && !is_outdated(reaction);
				if (commit && !replaced) {
					promote_record(reaction, record);
					if ((reaction.f & 4194304) !== 0) {
						for (let b = first_batch; b !== null; b = b.next) if (b !== this && !b.records?.has(reaction)) b.async_deriveds.get(reaction)?.reject(OBSOLETE);
					}
				}
				prune_edges(reaction);
			}
			abort_record(reaction, record);
		}
	}
	/**
	* A batch that committed while work inside a pending boundary was in flight stays linked, so that the results
	* arrive in it. Its writes are the real world now, part of every other batch's view, so it comes first from now
	* on: This ensures logic about who sees what values in intersects/merge/etc work correctly.
	*/
	#move_to_front() {}
	#unlink() {
		if (!this.linked) return;
		var prev = this.prev;
		var next = this.next;
		if (prev === null) first_batch = next;
		else prev.next = next;
		if (next === null) last_batch = prev;
		else next.prev = prev;
		this.linked = false;
		this.#release_records();
	}
};
/**
* Synchronously flush any pending updates.
* Returns void if no callback is provided, otherwise returns the result of calling the callback.
* During guarded runtime phases, the callback runs without draining pending work.
* @template [T=void]
* @param {(() => T) | undefined} [fn]
* @returns {T}
*/
function flushSync(fn) {
	return flush_sync(fn);
}
/**
* @template [T=void]
* @param {(() => T) | undefined} [fn]
* @returns {T}
*/
function flush_sync(fn) {
	var was_flushing_sync = is_flushing_sync;
	var previous_view_batch = view_batch !== current_batch ? view_batch : null;
	is_flushing_sync = true;
	try {
		var result;
		if (fn) {
			flush_sync();
			result = fn();
		}
		while (true) {
			flush_tasks();
			if (current_batch === null) return result;
			current_batch.flush();
		}
	} finally {
		is_flushing_sync = was_flushing_sync;
		view_batch = previous_view_batch;
	}
}
function infinite_loop_guard() {
	try {
		effect_update_depth_exceeded();
	} catch (error) {
		invoke_error_boundary(error, last_scheduled_effect);
	}
}
var is_flushing_effects = false;
/**
* Sources captured since the last effect in `flush_queued_effects` finished, including
* writes by its eager block reruns. Nested flushes use their own collector.
* @type {Set<Value> | null}
*/
var captured_writes = null;
/** @type {Set<Effect> | null} */
var eager_block_effects = null;
/**
* While block effects re-run eagerly (see `flush_queued_effects`), the writes of the effects that ran before the one
* whose writes caused the re-runs, which apply in their view (possibly none). `null` otherwise. The branches that
* these runs select/unskip are only appended (and those they skip detached) when the batch with the writes commits
* (see `should_defer_append`), and the teardowns that this causes see these writes, too (see `#run_callbacks`)
* @type {Map<Value, BatchValue> | null}
*/
var eager_block_writes = null;
/**
* An effect (as opposed to a render effect, which keeps the offscreen content up to date) inside a boundary
* that is still pending doesn't run when the batch commits. The boundary keeps it until it is revealed,
* and hands it to the batch that reveals it (see `Boundary#reveal`)
* TODO I feel like there's probably a less roundabout way to achieve this
* @param {Effect} effect
* @returns {boolean} whether the effect was deferred
*/
function defer_if_pending(effect) {
	if ((effect.f & 32772) !== 4) return false;
	for (var boundary = effect.b; boundary !== null; boundary = boundary.parent) if (boundary.is_pending) {
		boundary.defer_effect(effect);
		return true;
	}
	return false;
}
/**
* `earlier_writes` includes writes from the pre-effect phase. Eager block teardowns
* revert the running effect's writes, but not these earlier writes.
* @param {Array<Effect>} effects
* @param {Map<Value, BatchValue> | null} [earlier_writes]
* @returns {Map<Value, BatchValue> | null}
*/
function flush_queued_effects(effects, earlier_writes = null) {
	var length = effects.length;
	if (length === 0) return earlier_writes;
	var i = 0;
	while (i < length) {
		var effect = effects[i++];
		if ((effect.f & 24576) === 0 && !current_batch?.is_skipped(effect) && !defer_if_pending(effect) && is_dirty(effect)) {
			eager_block_effects = /* @__PURE__ */ new Set();
			var version = write_version;
			update_effect(effect);
			if (effect.edges === null && effect.first === null && effect.nodes === null && effect.teardown === null && effect.ac === null) unlink_effect(effect);
			if (eager_block_effects?.size > 0) {
				var previous_teardown_context = teardown_context;
				if (earlier_writes !== null) push_teardown_context(earlier_writes);
				var previous_eager_block_writes = eager_block_writes;
				eager_block_writes = new Map(earlier_writes);
				try {
					for (const e of eager_block_effects) {
						if ((e.f & 24576) !== 0 || current_batch?.is_skipped(e)) continue;
						/** @type {Effect[]} */
						const ordered_effects = [e];
						let ancestor = e.parent;
						while (ancestor !== null) {
							if (eager_block_effects.has(ancestor)) {
								eager_block_effects.delete(ancestor);
								ordered_effects.push(ancestor);
							}
							ancestor = ancestor.parent;
						}
						for (let j = ordered_effects.length - 1; j >= 0; j--) {
							const e = ordered_effects[j];
							if ((e.f & 24576) !== 0 || current_batch?.is_skipped(e)) continue;
							update_effect(e);
						}
					}
				} finally {
					eager_block_writes = previous_eager_block_writes;
					eager_block_effects?.clear();
					teardown_context = previous_teardown_context;
				}
			}
			if (write_version !== version && current_batch !== null && captured_writes !== null) for (const value of captured_writes) {
				var write = current_batch.current.get(value);
				if (write !== void 0 && write.wv > version) (earlier_writes ??= /* @__PURE__ */ new Map()).set(value, write);
			}
		}
		captured_writes?.clear();
	}
	eager_block_effects = null;
	return earlier_writes;
}
/**
* The next batch after `batch` that wrote `source`, if any. Its write comes after one of `batch` in order, so
* that one isn't the real-world value. Forks are skipped: their writes only exist in their own view of the world
* @param {Batch} batch
* @param {Value} source
*/
function later_writer(batch, source) {
	var later = batch.next;
	while (later !== null && (later.is_fork || !later.current.has(source))) later = later.next;
	return later;
}
/**
* Make a write the real-world value of `source`. A write to a derived is an assignment, whose
* value holds until one of the derived's dependencies is written after it (see `changed_since`)
* @param {Value} source
* @param {BatchValue} entry
*/
function apply(source, entry) {
	invalidate_derived_checks();
	source.v = entry.v;
	source.wv = entry.wv;
	source.f = entry.e ? source.f | ERROR_VALUE : source.f & ~ERROR_VALUE;
	if ((source.f & 2) !== 0) {
		source.f |= ASSIGNED;
		update_derived_status(source);
	}
}
/**
* Whether we are currently evaluating a `$state.eager(...)` expression
*/
var is_eager = false;
/**
* Run `fn` with the real world (i.e. the latest values) as the active view, regardless of which batch is active
* @template T
* @param {() => T} fn
*/
function in_real_world(fn) {
	var previous_batch_values = batch_values;
	var previous_view_cache = view_cache;
	var previous_view_batch = view_batch;
	batch_values = view_cache = view_batch = null;
	try {
		return fn();
	} finally {
		batch_values = previous_batch_values;
		view_cache = previous_view_cache;
		view_batch = previous_view_batch;
	}
}
/**
* Mark all the effects inside a skipped branch CLEAN, so that they can be correctly
* rescheduled later (if the branch survives, its effects are re-validated, see `unskip_effect`)
* @param {Effect} effect
* @param {number} min_version skip branches whose traversal stamp is below this (`0` to reset unconditionally)
*/
function reset_branch(effect, min_version) {
	if (min_version !== 0 && (effect.f & 32) !== 0 && effect.wv < min_version) return;
	set_signal_status(effect, CLEAN);
	var e = effect.first;
	while (e !== null) {
		reset_branch(e, min_version);
		e = e.next;
	}
}
// ../../node_modules/svelte/src/internal/client/reactivity/effects.js
/** @import { ComponentContext, ComponentContextLegacy, Derived, Effect, TemplateNode, TransitionManager } from '#client' */
/** @import { Blocker } from './async.js' */
/**
* @param {'$effect' | '$effect.pre' | '$inspect'} rune
*/
function validate_effect(rune) {
	if (active_effect === null) {
		if (active_reaction === null) effect_orphan(rune);
		effect_in_unowned_derived();
	}
	if (is_destroying_effect) effect_in_teardown(rune);
}
/**
* @param {Effect} effect
* @param {Effect} parent_effect
*/
function push_effect(effect, parent_effect) {
	var parent_last = parent_effect.last;
	if (parent_last === null) parent_effect.last = parent_effect.first = effect;
	else {
		parent_last.next = effect;
		effect.prev = parent_last;
		parent_effect.last = effect;
	}
}
/**
* @param {number} type
* @param {null | (() => void | (() => void))} fn
* @returns {Effect}
*/
function create_effect(type, fn) {
	var parent = active_effect;
	if (parent !== null && (parent.f & 8192) !== 0) type |= INERT;
	/** @type {Effect} */
	var effect = {
		ctx: component_context,
		deps: null,
		dv: null,
		edges: null,
		nodes: null,
		f: type | DIRTY | 512,
		first: null,
		fn,
		last: null,
		next: null,
		parent,
		b: parent && parent.b,
		prev: null,
		teardown: null,
		wv: 0,
		ac: null,
		r: current_renderer
	};
	/** @type {Effect | null} */
	var e = effect;
	if ((type & 4) !== 0) {
		if (collected_effects !== null) collected_effects.push(effect);
		else Batch.ensure().schedule(effect, DIRTY);
	} else if (fn !== null) {
		try {
			update_effect(effect);
		} catch (e) {
			destroy_effect(effect);
			throw e;
		}
		if (e.edges === null && e.teardown === null && e.nodes === null && e.first === e.last && (e.f & 524288) === 0) {
			e = e.first;
			if ((type & 16) !== 0 && (type & 65536) !== 0 && e !== null) e.f |= EFFECT_TRANSPARENT;
		}
	}
	if (e !== null) {
		e.parent = parent;
		if (parent !== null) push_effect(e, parent);
		if (active_reaction !== null && (active_reaction.f & 2) !== 0 && (type & 64) === 0) {
			var derived = active_reaction;
			(derived.effects ??= []).push(e);
		}
	}
	return effect;
}
/**
* Internal representation of `$effect.tracking()`
* @returns {boolean}
*/
function effect_tracking() {
	return active_reaction !== null && !untracking;
}
/**
* @param {() => void} fn
*/
function teardown(fn) {
	const effect = create_effect(8, null);
	set_signal_status(effect, CLEAN);
	effect.teardown = fn;
	return effect;
}
/**
* Internal representation of `$effect(...)`
* @param {() => void | (() => void)} fn
*/
function user_effect(fn) {
	validate_effect("$effect");
	var flags = active_effect.f;
	if (!active_reaction && (flags & 32) !== 0 && component_context !== null && !component_context.i) {
		var context = component_context;
		(context.e ??= []).push(fn);
	} else return create_user_effect(fn);
}
/**
* @param {() => void | (() => void)} fn
*/
function create_user_effect(fn) {
	return create_effect(4, fn);
}
/**
* Whether an eager effect (`$inspect`, `$state.eager`) was ever created. Until then no reaction
* has the `EAGER_EFFECT` flag, so code that handles eager effects can be skipped. Since this is only
* assigned in `eager_effect`, bundlers treat it as `false` when that isn't bundled, and remove
* the eager-effect handling it guards from apps that use neither `$state.eager` nor `$inspect`.
* It must be the first operand of those guards so that they can be folded away
*/
var eager_effects_used = false;
/**
* Internal representation of `$effect.root(...)`
* @param {() => void | (() => void)} fn
* @returns {() => void}
*/
function effect_root(fn) {
	Batch.ensure();
	const effect = create_effect(64 | EFFECT_PRESERVED, fn);
	return () => {
		destroy_effect(effect);
	};
}
/**
* An effect root whose children can transition out
* @param {() => void} fn
* @returns {(options?: { outro?: boolean }) => Promise<void>}
*/
function component_root(fn) {
	Batch.ensure();
	const effect = create_effect(64 | EFFECT_PRESERVED, fn);
	return (options = {}) => {
		return new Promise((fulfil) => {
			if (options.outro) pause_effect(effect, () => {
				destroy_effect(effect);
				fulfil(void 0);
			});
			else {
				destroy_effect(effect);
				fulfil(void 0);
			}
		});
	};
}
/**
* @param {() => void | (() => void)} fn
* @returns {Effect}
*/
function effect(fn) {
	return create_effect(4, fn);
}
/**
* @param {() => void | (() => void)} fn
* @returns {Effect}
*/
function render_effect(fn, flags = 0) {
	return create_effect(8 | flags, fn);
}
/**
* @param {(...expressions: any) => void | (() => void)} fn
* @param {Array<() => any>} sync
* @param {Array<() => Promise<any>>} async
* @param {Blocker[]} blockers
*/
function template_effect(fn, sync = [], async = [], blockers = []) {
	flatten(blockers, sync, async, (values) => {
		create_effect(8, () => {
			fn(...values.map(get));
		});
	});
}
/**
* @param {() => void | (() => void)} fn
* @param {number} flags
*/
function block(fn, flags = 0) {
	return create_effect(16 | flags, fn);
}
/**
* @param {(() => void)} fn
* @param {number} flags
*/
function managed(fn, flags = 0) {
	return create_effect(MANAGED_EFFECT | flags, fn);
}
/**
* @param {(() => void)} fn
*/
function branch(fn) {
	return create_effect(32 | EFFECT_PRESERVED, fn);
}
/**
* @param {Effect} effect
*/
function execute_effect_teardown(effect) {
	var teardown = effect.teardown;
	if (teardown !== null) {
		effect.teardown = null;
		const previously_destroying_effect = is_destroying_effect;
		const previous_teardown_version = teardown_version;
		const previous_teardown_context = teardown_context;
		const previous_reaction = active_reaction;
		set_is_destroying_effect(true);
		set_active_reaction(null);
		try {
			teardown.call(null);
		} catch (error) {
			invoke_error_boundary(error, effect.parent);
		} finally {
			set_is_destroying_effect(previously_destroying_effect, previous_teardown_version);
			set_teardown_context(previous_teardown_context);
			set_active_reaction(previous_reaction);
		}
	}
}
/**
* @param {Effect} signal
* @param {boolean} remove_dom
* @returns {void}
*/
function destroy_effect_children(signal, remove_dom = false) {
	var effect = signal.first;
	signal.first = signal.last = null;
	while (effect !== null) {
		abort_all(effect);
		var next = effect.next;
		if ((effect.f & 64) !== 0) detach_root_effect(effect);
		else destroy_effect(effect, remove_dom);
		effect = next;
	}
}
/**
* @param {Effect} signal
* @returns {void}
*/
function destroy_block_effect_children(signal) {
	var effect = signal.first;
	while (effect !== null) {
		var next = effect.next;
		if ((effect.f & 64) !== 0) {
			unlink_effect(effect);
			detach_root_effect(effect);
		} else if ((effect.f & 32) === 0) destroy_effect(effect);
		effect = next;
	}
}
/**
* Turns a child root effect into an independent root when the effect it was
* created in is destroyed or re-run. If the root was already marked for the
* active traversal pass, enqueue it so this pass still traverses it.
* @param {Effect} effect
*/
function detach_root_effect(effect) {
	effect.parent = effect.prev = effect.next = null;
	enqueue_detached_root(effect);
}
/**
* @param {Effect} effect
* @param {boolean} [remove_dom]
* @returns {void}
*/
function destroy_effect(effect, remove_dom = true) {
	var removed = false;
	try {
		if ((remove_dom || (effect.f & 262144) !== 0) && effect.nodes !== null && effect.nodes.end !== null) {
			remove_effect_dom(effect.nodes.start, effect.nodes.end);
			removed = true;
		}
		effect.f |= DESTROYING;
		destroy_effect_children(effect, remove_dom && !removed);
		remove_reactions(effect);
		var transitions = effect.nodes && effect.nodes.t;
		if (transitions !== null) for (const transition of transitions) transition.stop();
		execute_effect_teardown(effect);
	} finally {}
	effect.f ^= DESTROYING;
	effect.f |= DESTROYED;
	var parent = effect.parent;
	if (parent !== null && parent.first !== null) unlink_effect(effect);
	effect.next = effect.prev = effect.teardown = effect.ctx = effect.deps = effect.dv = effect.edges = effect.fn = effect.nodes = effect.ac = effect.b = effect.r = null;
}
/**
*
* @param {TemplateNode | null} node
* @param {TemplateNode} end
*/
function remove_effect_dom(node, end) {
	while (node !== null) {
		/** @type {TemplateNode | null} */
		var next = node === end ? null : /* @__PURE__ */ get_next_sibling(node);
		remove_node(node);
		node = next;
	}
}
/**
* Detach an effect from the effect tree, freeing up memory and
* reducing the amount of work that happens on subsequent traversals
* @param {Effect} effect
*/
function unlink_effect(effect) {
	var parent = effect.parent;
	var prev = effect.prev;
	var next = effect.next;
	if (prev !== null) prev.next = next;
	if (next !== null) next.prev = prev;
	if (parent !== null) {
		if (parent.first === effect) parent.first = next;
		if (parent.last === effect) parent.last = prev;
	}
}
/**
* When a block effect is removed, we don't immediately destroy it or yank it
* out of the DOM, because it might have transitions. Instead, we 'pause' it.
* It stays around (in memory, and in the DOM) until outro transitions have
* completed, and if the state change is reversed then we _resume_ it.
* A paused effect does not update, and the DOM subtree becomes inert.
* @param {Effect} effect
* @param {() => void} [callback]
* @param {boolean} [destroy]
*/
function pause_effect(effect, callback, destroy = true) {
	/** @type {TransitionManager[]} */
	var transitions = [];
	effect.f |= 256;
	pause_children(effect, transitions, true);
	var fn = () => {
		if (destroy) destroy_effect(effect);
		if (callback) callback();
	};
	var remaining = transitions.length;
	if (remaining > 0) {
		var context = teardown_context;
		var check = () => {
			if (!--remaining) {
				var previous_context = teardown_context;
				try {
					if (context) {
						context.derived_cache.clear();
						set_teardown_context(context);
					}
					fn();
				} finally {
					if (context) set_teardown_context(previous_context);
				}
			}
		};
		for (var transition of transitions) transition.out(check);
	} else fn();
}
/**
* @param {Effect} effect
* @param {TransitionManager[]} transitions
* @param {boolean} local
*/
function pause_children(effect, transitions, local) {
	if ((effect.f & 8192) !== 0) return;
	effect.f ^= INERT;
	var t = effect.nodes && effect.nodes.t;
	if (t !== null) {
		for (const transition of t) if (transition.is_global || local) transitions.push(transition);
	}
	var child = effect.first;
	while (child !== null) {
		var sibling = child.next;
		if ((child.f & 64) === 0) {
			var transparent = (child.f & 65536) !== 0 || (child.f & 32) !== 0 && (effect.f & 16) !== 0;
			pause_children(child, transitions, transparent ? local : false);
		}
		child = sibling;
	}
}
/**
* The opposite of `pause_effect`. We call this if (for example)
* `x` becomes falsy then truthy: `{#if x}...{/if}`
* @param {Effect} effect
*/
function resume_effect(effect) {
	effect.f &= -257;
	resume_children(effect, true);
}
/**
* @param {Effect} effect
* @param {boolean} local
*/
function resume_children(effect, local) {
	if ((effect.f & 256) !== 0) return;
	if ((effect.f & 8192) === 0) return;
	effect.f ^= INERT;
	if ((effect.f & 1024) === 0 || false) Batch.ensure().schedule(effect, MAYBE_DIRTY);
	var child = effect.first;
	while (child !== null) {
		var sibling = child.next;
		var transparent = (child.f & 65536) !== 0 || (child.f & 32) !== 0;
		resume_children(child, transparent ? local : false);
		child = sibling;
	}
	var t = effect.nodes && effect.nodes.t;
	if (t !== null) {
		for (const transition of t) if (transition.is_global || local) transition.in();
	}
}
/**
* @param {Effect} effect
* @param {DocumentFragment} fragment
*/
function move_effect(effect, fragment) {
	if (!effect.nodes) return;
	try {
		/** @type {TemplateNode | null} */
		var node = effect.nodes.start;
		var end = effect.nodes.end;
		while (node !== null) {
			/** @type {TemplateNode | null} */
			var next = node === end ? null : /* @__PURE__ */ get_next_sibling(node);
			append_child(fragment, node);
			node = next;
		}
	} finally {}
}
// ../../node_modules/svelte/src/internal/client/legacy.js
/**
* @type {Set<Value> | null}
* @deprecated
*/
var captured_signals = null;
// ../../node_modules/svelte/src/internal/client/dom/elements/misc.js
/**
* @param {HTMLElement} dom
* @param {boolean} value
* @returns {void}
*/
function autofocus(dom, value) {
	if (value) {
		const body = document.body;
		dom.autofocus = true;
		queue_micro_task(() => {
			if (document.activeElement === body) dom.focus();
		});
	}
}
var listening_to_form_reset = false;
function add_form_reset_listener() {
	if (!listening_to_form_reset) {
		listening_to_form_reset = true;
		add_event_listener(document, "reset", (evt) => {
			Promise.resolve().then(() => {
				if (!evt.defaultPrevented) for (const e of evt.target.elements)
 /** @type {any} */ e[FORM_RESET_HANDLER]?.();
			});
		}, { capture: true });
	}
}
// ../../node_modules/svelte/src/internal/client/dom/elements/bindings/shared.js
/**
* @template T
* @param {() => T} fn
*/
function without_reactive_context(fn) {
	var previous_reaction = active_reaction;
	var previous_effect = active_effect;
	set_active_reaction(null);
	set_active_effect(null);
	try {
		return fn();
	} finally {
		set_active_reaction(previous_reaction);
		set_active_effect(previous_effect);
	}
}
/**
* Listen to the given event, and then instantiate a global form reset listener if not already done,
* to notify all bindings when the form is reset
* @param {HTMLElement} element
* @param {string} event
* @param {(is_reset?: true) => void} handler
* @param {(is_reset?: true) => void} [on_reset]
*/
function listen_to_event_and_reset_event(element, event, handler, on_reset = handler) {
	element.addEventListener(event, () => without_reactive_context(handler));
	const prev = element[FORM_RESET_HANDLER];
	if (prev)
 /** @type {any} */ element[FORM_RESET_HANDLER] = () => {
		prev();
		on_reset(true);
	};
	else
 /** @type {any} */ element[FORM_RESET_HANDLER] = () => on_reset(true);
	add_form_reset_listener();
}
// ../../node_modules/svelte/src/internal/client/runtime.js
/** @import { BatchRecord, BatchValue, Derived, DerivedRecord, Effect, Reaction, Source, Value } from '#client' */
var is_destroying_effect = false;
/** The write version when the running teardown started — later writes happened in it, and aren't reverted */
var teardown_version = 0;
/**
* @param {boolean} value
* @param {number} [version]
*/
function set_is_destroying_effect(value, version = write_version) {
	is_destroying_effect = value;
	teardown_version = version;
}
/**
* The result of the latest run of a derived in a teardown, which only the teardown sees: `update_dependencies` sets
* it — that's where the run's dependencies, which determine its version, are known — instead of storing the run, and
* `teardown_view` takes it right after `execute_derived`
* @type {BatchValue}
*/
var teardown_run = {
	v: void 0,
	wv: 0,
	e: false,
	assigned: false
};
/** @type {null | Reaction} */
var active_reaction = null;
var untracking = false;
/** @param {null | Reaction} reaction */
function set_active_reaction(reaction) {
	active_reaction = reaction;
}
/** @type {null | Effect} */
var active_effect = null;
/** @param {null | Effect} effect */
function set_active_effect(effect) {
	active_effect = effect;
}
/**
* When sources are created within a reaction, reading and writing
* them within that reaction should not cause a re-run
* @type {null | Set<Value>}
*/
var current_sources = null;
/** @param {Value} value */
function push_reaction_value(value) {
	if (active_reaction !== null && ((active_reaction.f & 2097152) !== 0 || (active_reaction.f & 2) !== 0)) (current_sources ??= /* @__PURE__ */ new Set()).add(value);
}
/**
* The dependencies of the reaction that is currently being executed. In many cases,
* the dependencies are unchanged between runs, and so this will be `null` unless
* and until a new dependency is accessed — we track this via `skipped_deps`
* @type {null | Value[]}
*/
var new_deps = null;
var skipped_deps = 0;
/**
* The versions of the disconnected deriveds that the current reaction's run read while a view of the world was
* active, as `get_view` returned them. The view's cache doesn't hold disconnected deriveds, so it can't tell
* afterwards which version the run saw (see `seen_version`), but the run itself knows. `-1` if it read different
* versions of the same derived
* @type {Map<Derived, number> | null}
*/
var view_read_versions = null;
/**
* Tracks writes that the effect it's executed in doesn't listen to yet,
* so that the dependency can be added to the effect later on if it then reads it
* @type {null | Value[]}
*/
var untracked_writes = null;
/** @param {null | Value[]} value */
function set_untracked_writes(value) {
	untracked_writes = value;
}
/**
* @type {number} Used by sources and deriveds for handling updates: every new value — whether it is
* the real-world (i.e. latest) one, or only exists within a batch — gets a new version. Versions
* identify values, they are only ever compared for equality (except for `$inspect.trace`).
* Version starts from 1 so that unowned deriveds differentiate between a created effect and a run one for tracing
**/
var write_version = 1;
/** @type {number} Used to version each read of a source of derived to avoid duplicating dependencies inside a reaction */
var read_version = 0;
var update_version = read_version;
/** @param {number} value */
function set_update_version(value) {
	update_version = value;
}
/** Number of dependency checks in an outermost derived read, or 0 outside one. */
var checked_deps = 0;
/**
* Successfully checked disconnected deriveds, valid only within that read: `null` for a check in the real world,
* else what `get_view` resolved in the active view (which doesn't change during a read) — which the view's cache
* can't hold, since nothing would remove it when it becomes stale. With the version it had, since it can be the
* derived itself (its global state applies), whose run a real-world evaluation can replace
* @type {Map<Derived, { entry: Derived | DerivedRecord | BatchValue, wv: number } | null> | null}
*/
var derived_checks = null;
/** Explicit writes can invalidate checks even before the memo is allocated. */
var derived_checks_version = 0;
function invalidate_derived_checks() {
	if (checked_deps !== 0) {
		derived_checks?.clear();
		derived_checks_version++;
	}
}
/** End an outermost derived read (see `get`) */
function end_derived_checks() {
	checked_deps = 0;
	derived_checks = null;
}
/**
* What `get_view` resolved for a disconnected derived earlier in the current outermost derived read, if anything
* @param {Derived} derived
* @returns {Derived | DerivedRecord | BatchValue | undefined}
*/
function get_view_check(derived) {
	if (derived_checks === null) return;
	var check = derived_checks.get(derived);
	if (check && check.entry.wv === check.wv) return check.entry;
}
/**
* Remember what `get_view` resolved for a disconnected derived, unless an explicit write happened since it
* started (`version` is the `derived_checks_version` from then), which may have invalidated what it read
* @param {Derived} derived
* @param {Derived | DerivedRecord | BatchValue} entry
* @param {number} version
*/
function set_view_check(derived, entry, version) {
	if (derived_checks !== null && version === derived_checks_version) derived_checks.set(derived, {
		entry,
		wv: entry.wv
	});
}
/** @param {boolean} [is_derived] A computed result, rather than an explicit write (including a derived assignment). */
function increment_write_version(is_derived = false) {
	if (!is_derived) invalidate_derived_checks();
	return ++write_version;
}
/**
* The version `signal` has in the active view of the world, bringing deriveds up to date
* @param {Value} signal
*/
function version_of(signal) {
	if (batch_values === null) {
		update_derived(signal);
		return signal.wv;
	}
	if ((signal.f & 2) !== 0) return get_view(signal).wv;
	return (batch_values.get(signal) ?? signal).wv;
}
/**
* Whether the values with the given versions are (still) what `deps` hold in the active view of the world.
* Dependencies are checked in order and deriveds are brought up to date along the way, so that we
* don't evaluate a derived that the reaction would no longer read (e.g. `a ? b : c` where `a` changed)
* @param {Value[] | null} deps
* @param {number[]} dv
*/
function is_current(deps, dv) {
	if (deps !== null) {
		if (checked_deps !== 0 && batch_values !== null) {
			checked_deps += dv.length;
			if (checked_deps > 1e5) derived_checks ??= /* @__PURE__ */ new Map();
		}
		for (var i = 0; i < dv.length; i++) if (version_of(deps[i]) !== dv[i]) return false;
	}
	return true;
}
/**
* Whether none of `deps` has been written since the version `wv` in the active view of the world, which is
* how a value assigned to a derived (whose version is `wv`) holds: until one of the values read by the run
* that applies in the view (see `get_view`) is written after it. Comparing versions with those the
* dependencies had at the time of the assignment, like `is_current` does, wouldn't work: a view might undo
* a write the assignment saw, and a committed fork might apply one it didn't see — but both writes happened
* before the assignment, so they don't make it outdated.
*
* This (and its counterpart in `teardown_view`) is where versions are compared by order across views. That only works for versions of writes
* (including assignments), which are allocated when the write happens. A derived's version is allocated when it is
* evaluated, which can be after the assignment even if everything it read was written before it (e.g. because it is
* evaluated lazily, or again in another view). So a derived only counts as changed if, in addition, one of the
* values its run in the view read was written after the assignment
* @param {Value[] | null} deps
* @param {number} wv
* @param {Set<Derived | DerivedRecord | BatchValue> | null} [unchanged] runs that this walk found unchanged,
* to avoid walking a derived that is reachable by more than one path (e.g. a diamond) once per path. Only valid
* within one top-level call: `wv` and the view are fixed, and the walk itself doesn't write anything
*/
function changed_since(deps, wv, unchanged = null) {
	if (deps !== null) for (var i = 0; i < deps.length; i++) {
		var dep = deps[i];
		if ((dep.f & 2) === 0) {
			if (version_of(dep) > wv) return true;
			continue;
		}
		/** @type {Derived | DerivedRecord | BatchValue} */
		var run = dep;
		if (batch_values === null) update_derived(dep);
		else run = get_view(dep);
		if (run.wv > wv) {
			if (run === dep ? (dep.f & 67108864) !== 0 : !("dv" in run)) return true;
			if (unchanged === null) unchanged = /* @__PURE__ */ new Set();
			else if (unchanged.has(run)) continue;
			if (changed_since(
				/** @type {DerivedRecord} */
				run.deps,
				wv,
				unchanged
			)) return true;
			unchanged.add(run);
		}
	}
	return false;
}
/**
* For block/async effects returns the record of the {@link view_batch} (if any), else reaction itself.
* @param {Reaction} reaction
* @returns {Reaction | BatchRecord}
*/
function run_of(reaction) {
	return (reaction.f & 4194320) !== 0 && view_batch?.get_record(reaction) || reaction;
}
/**
* Determines whether a derived or effect is dirty.
* If it is MAYBE_DIRTY (or an assigned derived) and isn't, will set the status to CLEAN.
* Deriveds are only checked like this in the real world — within the view of a batch,
* see {@link get_view}. Effects are checked against the run that applies (see `run_of`).
* @param {Reaction} reaction
* @returns {boolean}
*/
function is_dirty(reaction) {
	var flags = reaction.f;
	if ((flags & 6144) === 0) return false;
	if ((flags & 67108864) !== 0) {
		if (changed_since(reaction.deps, reaction.wv)) return true;
	} else if ((flags & 2048) !== 0) return true;
	else {
		var run = run_of(reaction);
		var deps = run.deps;
		var dv = run.dv;
		if (dv === null) return true;
		if (batch_values === null) {
			var checking = checked_deps !== 0;
			var checks_version = derived_checks_version;
			if (checking) {
				checked_deps += dv.length;
				if (checked_deps > 1e5) {
					derived_checks ??= /* @__PURE__ */ new Map();
					if ((flags & 512) === 0 && derived_checks.get(reaction) === null) return false;
				}
			}
			for (var i = 0, length = dv.length; i < length; i++) {
				var dependency = deps[i];
				update_derived(dependency);
				if (dependency.wv !== dv[i]) return true;
			}
			if (checking && (flags & 514) === 2 && checks_version === derived_checks_version) derived_checks?.set(reaction, null);
		} else if (!is_current(deps, dv)) return true;
	}
	if ((flags & 512) !== 0) set_signal_status(reaction, CLEAN);
	return false;
}
/**
* @param {Value} value
* @param {Effect} effect
* @param {Set<Reaction>} [seen]
*/
function schedule_possible_effect_self_invalidation(value, effect, seen) {
	var reactions = value.reactions;
	if (reactions === null) return;
	if (current_sources !== null && current_sources.has(value)) return;
	var status = seen === void 0 ? DIRTY : MAYBE_DIRTY;
	for (var i = 0; i < reactions.length; i++) {
		var reaction = reactions[i];
		if ((reaction.f & 2) !== 0) {
			var derived = reaction;
			seen ??= /* @__PURE__ */ new Set();
			if (seen.has(derived)) continue;
			seen.add(derived);
			schedule_possible_effect_self_invalidation(derived, effect, seen);
		} else if (effect === reaction) Batch.ensure().schedule(effect, status);
	}
}
/**
* The controller of the signal of the run in progress, if it asked for one (see `get_abort_signal`). Once the run is
* done, it's stored with the run: on the reaction for its global run, or on the record a batch holds of it
* @type {AbortController | null}
*/
var abort_controller = null;
/**
* Whether `getAbortSignal()` was ever called. Until then `abort_controller` is `null`, no reaction has the
* `HAS_ABORT_CONTROLLER` flag, and every `ac` (of reactions and of batch records) is `null`/`undefined`, so
* code that handles abort signals can be skipped. Since this is only assigned in `get_abort_signal`, bundlers
* treat it as `false` when that isn't bundled, and remove the abort-signal handling it guards from apps that
* don't use `getAbortSignal()`. It must be the first operand of those guards so that they can be folded away
*/
var abort_signals_used = false;
/** @param {AbortController | null | undefined} controller */
function abort_signal(controller) {
	if (abort_signals_used && controller) without_reactive_context(() => controller.abort(STALE_REACTION));
}
/**
* Abort the signal of a record of `reaction` that a batch replaces or drops — unless another batch holds the
* record, too (see `keep_global_run`), in which case it aborts once the last one lets go of it
* @param {Reaction} reaction
* @param {BatchRecord | undefined} record
* @param {boolean} [rerun] whether `reaction` is about to run again (see `abort_replaced`). The active batch
* and the batches that the new run supersedes still hold the record then, but don't count
*/
function abort_record(reaction, record, rerun = false) {
	if (!abort_signals_used || !record?.ac) return;
	for (var b = first_batch; b !== null; b = b.next) if (b.records?.get(reaction) === record && !(rerun && (b === view_batch || supersedes(current_batch, b)))) return;
	abort_signal(record.ac);
	record.ac = null;
}
/**
* Before `reaction` runs again, abort the signals of the runs it replaces: its run in the active batch (which the
* new run replaces either way, see `update_record`), its global run if the new run is going to replace that one,
* and the runs of earlier batches that a run in a real batch supersedes (see `supersedes`). (Forks stay
* independent until they're committed or discarded.) Whether a derived's run in a view replaces the global run
* is only known once it's done (see `set_global_signal`) — unless the global run is outdated in the real world
* anyway
* @param {Reaction} reaction
* @param {number} flags
*/
function abort_replaced(reaction, flags) {
	var batch = current_batch;
	var is_derived = (flags & 2) !== 0;
	if (is_derived && is_destroying_effect && !is_eager) return;
	var real = batch === null || !batch.is_fork;
	abort_record(reaction, view_batch?.records?.get(reaction), true);
	if (is_derived ? batch_values === null || real && is_outdated(reaction) : real) abort_signal(reaction.ac);
	for (var b = first_batch; b !== null; b = b.next) if (supersedes(batch, b)) abort_record(reaction, b.records?.get(reaction), true);
}
/**
* The run that just ended is the global state of `reaction`: its signal replaces the global run's, which aborts —
* unless other batches took that run over, along with its signal (see `keep_global_run`)
* @param {Reaction} reaction
*/
function set_global_signal(reaction) {
	abort_signal(reaction.ac);
	reaction.ac = abort_controller;
}
/**
* Whether a run is invalid or a dependency's real-world version has changed.
* This does not evaluate derived dependencies, which may themselves be outdated.
* @param {Reaction | BatchRecord} run
*/
function is_outdated({ deps, dv }) {
	return dv === null || dv.some((version, i) => deps[i].wv !== version);
}
/**
* Whether a run in `batch` supersedes the runs of batch `other`, so that their signals abort (see `abort_replaced`):
* a run in a real batch supersedes those of earlier batches whose writes it saw — because it ran in the real world,
* or in a view that folds them, or undoes none of their writes (e.g. because they committed, see `Batch#activate`).
* The runs of other earlier batches read their writes, which this run didn't see, so they still apply in their
* views. Forks stay independent until they're committed or discarded
* @param {Batch | null} batch
* @param {Batch} other
*/
function supersedes(batch, other) {
	return batch !== null && !batch.is_fork && !other.is_fork && other.id < batch.id && (batch_values === null || other.previous.size === 0 || batch.folded.includes(other));
}
/**
* Abort all signals of `reaction` (see `getAbortSignal`), e.g. because it's destroyed.
* Returns whether a run had requested a signal, even if it was already aborted
* @param {Reaction} reaction
*/
function abort_all(reaction) {
	if (!abort_signals_used || (reaction.f & 0x8000000) === 0) return false;
	reaction.f ^= HAS_ABORT_CONTROLLER;
	abort_signal(reaction.ac);
	reaction.ac = null;
	for (var b = first_batch; b !== null; b = b.next) {
		var record = b.records?.get(reaction);
		if (record?.ac) {
			abort_signal(record.ac);
			record.ac = null;
		}
	}
	return true;
}
/**
* Whether or not we should unconditionally record a reaction run within a batch, as opposed
* to updating the signal directly. True for async effects, and previously-initialized
* block effects (as long as they run during traversal, rather than on commit)
* @param {number} flags
*/
function is_recorded_effect(flags) {
	if ((flags & 4194304) === 0 && (flags & 32784) !== 32784) return false;
	return view_batch !== null && view_batch === current_batch;
}
/** @param {Reaction} reaction */
function update_reaction(reaction) {
	const batch = current_batch;
	var previous_deps = new_deps;
	var previous_skipped_deps = skipped_deps;
	var previous_view_read_versions = view_read_versions;
	var previous_untracked_writes = untracked_writes;
	var previous_reaction = active_reaction;
	var previous_sources = current_sources;
	var previous_component_context = component_context;
	var previous_untracking = untracking;
	var previous_update_version = update_version;
	var flags = reaction.f;
	new_deps = null;
	skipped_deps = 0;
	view_read_versions = null;
	untracked_writes = null;
	active_reaction = (flags & 96) === 0 ? reaction : null;
	current_sources = null;
	set_component_context(reaction.ctx);
	untracking = false;
	update_version = ++read_version;
	var previous_abort_controller = abort_controller;
	abort_controller = null;
	if (abort_signals_used && (flags & 0x8000000) !== 0) abort_replaced(reaction, flags);
	try {
		reaction.f |= REACTION_IS_UPDATING;
		var result = (0, reaction.fn)();
		reaction.f |= REACTION_RAN;
		update_dependencies(reaction, flags, result, false);
		if (is_runes() && untracked_writes !== null && !untracking && (new_deps !== null || skipped_deps > 0) && (reaction.f & 6146) === 0) for (var i = 0; i < untracked_writes.length; i++) schedule_possible_effect_self_invalidation(untracked_writes[i], reaction);
		if (previous_reaction !== null && previous_reaction !== reaction) {
			read_version++;
			if (previous_reaction.deps !== null) for (let i = 0; i < previous_skipped_deps; i += 1) previous_reaction.deps[i].rv = read_version;
			if (previous_deps !== null) for (const dep of previous_deps) dep.rv = read_version;
			if (untracked_writes !== null) {
				if (previous_untracked_writes === null) previous_untracked_writes = untracked_writes;
				else previous_untracked_writes.push(...untracked_writes);
			}
		}
		return result;
	} catch (error) {
		var value = error;
		try {
			value = handle_error(error);
		} finally {
			update_dependencies(reaction, flags, value, value === error);
		}
		return value;
	} finally {
		var signal = abort_controller?.signal;
		if (abort_signals_used && batch !== null && signal !== void 0) signal.addEventListener("abort", () => {
			if (current_batch !== null) {
				const target = merge_target(batch);
				if (target !== current_batch && target.linked && !target.is_fork) current_batch.merge_requests.add(target);
			}
		});
		reaction.f ^= REACTION_IS_UPDATING;
		new_deps = previous_deps;
		skipped_deps = previous_skipped_deps;
		view_read_versions = previous_view_read_versions;
		untracked_writes = previous_untracked_writes;
		active_reaction = previous_reaction;
		current_sources = previous_sources;
		set_component_context(previous_component_context);
		untracking = previous_untracking;
		update_version = previous_update_version;
		abort_controller = previous_abort_controller;
	}
}
/**
* Store the result of the current run of `reaction` where it belongs — the versions of the
* values it read and, for a derived, its value — and update the edges of the graph.
*
* A run belongs to the real world — and becomes the reaction's global state — unless
* - it is a derived that read values which aren't the latest ones (it is then stored in the batch
*   whose view of the world it ran in, see {@link get_view})
* - it is an effect run that belongs to a batch (see {@link update_record})
* - it is a derived evaluated in a teardown, in which case only the teardown sees it (see `teardown_view`)
*
* The edges of the graph (`reaction.edges` and the `reactions` of its dependencies) are a
* superset of the dependencies of every live record, so that changes to any of them reach
* the reaction. Global runs prune edges that neither the new run nor any batch record needs.
* @param {Reaction} reaction
* @param {number} flags the flags of the reaction before the run
* @param {any} value the value of the run (only relevant for deriveds)
* @param {boolean} error whether the value is an error
*/
function update_dependencies(reaction, flags, value, error) {
	var deps = reaction.deps;
	var length = skipped_deps + (new_deps === null ? 0 : new_deps.length);
	var dv = reaction.dv;
	if ((reaction.f & 16384) !== 0) {
		abort_signal(abort_controller);
		return;
	}
	if (abort_signals_used && abort_controller !== null && (reaction.f & 0x8000000) === 0) {
		abort_signal(abort_controller);
		abort_controller = null;
	}
	if ((flags & 2) !== 0 && is_destroying_effect && !is_eager) {
		var wv = 0;
		for (var j = 0; j < length; j++) {
			var dep = j < skipped_deps ? deps[j] : /** @type {Value[]} */ new_deps[j - skipped_deps];
			wv = Math.max(wv, teardown_version_of(dep));
		}
		teardown_run = {
			v: value,
			wv,
			e: error,
			assigned: (flags & ASSIGNED) !== 0
		};
		return;
	}
	if ((flags & 2) !== 0 && batch_values === null && first_batch !== null && first_batch.next !== null) keep_global_run(reaction, flags);
	if (new_deps === null && batch_values === null && dv !== null && length === deps?.length && reaction.edges === deps && (flags & 4194320) === 0) {
		for (var i = 0; i < length; i++) dv[i] = deps[i].wv;
		if (dv.length !== length) dv.length = length;
		if ((flags & 2) !== 0) set_derived_value(reaction, value, error);
		if (abort_signals_used && (reaction.ac || abort_controller)) set_global_signal(reaction);
		return;
	}
	update_record(reaction, flags, length, value, error);
}
/**
* Make `value` the (real-world) value of `derived` — it keeps its version if it is the same value
* @param {Derived} derived
* @param {any} value
* @param {boolean} error
*/
function set_derived_value(derived, value, error) {
	var flags = derived.f & ~ASSIGNED;
	if (error || (flags & 8388608) !== 0 || !derived.equals(value)) {
		derived.v = value;
		derived.wv = increment_write_version(true);
		flags = error ? flags | ERROR_VALUE : flags & ~ERROR_VALUE;
	}
	derived.f = flags;
	update_derived_status(derived);
}
/**
* The general case of `update_dependencies`, which
* 1. decides where the run belongs: to the batch whose view of the world is active (as a record, see
*    `Batch#records`), or to the real world (as the reaction's global state)
* 2. records the versions of the values the run read (`dv`)
* 3. updates the edges of the graph
* 4. stores the run where it belongs
* @param {Reaction} reaction
* @param {number} flags the flags of the reaction before the run
* @param {number} length the number of values the run read
* @param {any} value the value of the run (only relevant for deriveds)
* @param {boolean} error whether the value is an error
*/
function update_record(reaction, flags, length, value, error) {
	var should_record = is_recorded_effect(flags);
	if (batch_values !== null && (flags & 2) !== 0) {
		var written = batch_values.get(reaction);
		if (written !== void 0 && written.wv !== reaction.wv) should_record = true;
	}
	var deps = reaction.deps;
	var read = deps;
	if (new_deps !== null || skipped_deps !== deps?.length) read = skipped_deps === 0 ? new_deps : /** @type {Value[]} */ deps.slice(0, skipped_deps).concat(new_deps ?? []);
	var dv = !should_record && batch_values === null && reaction.dv !== null ? reaction.dv : [];
	for (var i = 0; i < length; i++) {
		var dep = read[i];
		dv[i] = seen_version(dep);
		if (batch_values !== null && (flags & 2) !== 0 && (dv[i] !== dep.wv || (dep.f & 1026) === 2)) should_record = true;
	}
	if (dv.length !== length) dv.length = length;
	if (!should_record && batch_values !== null && (flags & 2) !== 0) keep_global_run(reaction, flags);
	var keep = should_record || has_batch_record(reaction);
	var tracking = effect_tracking() && (reaction.f & 512) !== 0;
	var edges = reaction.edges;
	if (should_record && edges !== null) {
		if (new_deps !== null) {
			reaction.edges = edges = edges.slice();
			for (dep of new_deps) if (!includes.call(edges, dep)) {
				edges.push(dep);
				if (tracking) (dep.reactions ??= []).push(reaction);
			}
		}
	} else if (!keep && edges === deps) {
		if (edges !== null) for (i = skipped_deps; i < edges.length; i++) remove_reaction(reaction, edges[i]);
		if (tracking && new_deps !== null) for (dep of new_deps) (dep.reactions ??= []).push(reaction);
		reaction.edges = read;
	} else {
		var added = new Set(read);
		if (keep) for (var b = first_batch; b !== null; b = b.next) for (dep of b.records?.get(reaction)?.deps ?? []) added.add(dep);
		var next = keep ? Array.from(added) : read;
		for (dep of edges ?? []) if (!added.delete(dep)) remove_reaction(reaction, dep);
		if (tracking) for (dep of added) (dep.reactions ??= []).push(reaction);
		reaction.edges = next;
	}
	if (should_record) {
		var batch = view_batch;
		(batch.records ??= /* @__PURE__ */ new Map()).set(reaction, (flags & 2) !== 0 ? {
			deps: read,
			dv,
			v: value,
			e: error,
			wv: derived_version(reaction, batch, value, error),
			ac: abort_controller
		} : {
			deps: read,
			dv,
			ac: abort_controller
		});
	} else {
		reaction.deps = read;
		reaction.dv = dv;
		if (abort_signals_used && (reaction.ac || abort_controller)) set_global_signal(reaction);
		if ((flags & 2) !== 0) {
			set_derived_value(reaction, value, error);
			view_batch?.records?.delete(reaction);
		}
	}
}
/**
* A run of `derived` that becomes its global state replaces the current one, which other batches may still see:
* their views differ from the real world, and can undo the writes that made it outdated. It is kept as a record in
* each of them that doesn't have one, so that they don't evaluate the derived again — which would give an equal value
* a new version, and re-run what saw the current one (restarting async work, for example). That's also the case if
* the new value is equal, and so keeps its version: the derived itself would still run again, with whatever side
* effects it has (like asking for a new abort signal). (Like any record, it is only used where it `is_current`)
*
* If the derived uses an abort signal, the kept run's may have been aborted when the derived ran again. Only the batches
* that the new run supersedes (see `supersedes`) keep it regardless — it stays aborted for them until something it read
* changes in their view. The others (forks, later batches) evaluate the derived again.
*
* A fork's run supersedes nothing, though, so the run it replaces isn't aborted: a batch may still be waiting for it.
* Every other batch keeps it then, and the record takes over its signal, which aborts once no batch holds the record
* anymore (see `abort_record`)
* @param {Derived} derived
* @param {number} flags the flags of the derived before the run
*/
function keep_global_run(derived, flags) {
	var dv = derived.dv;
	if (dv === null || dv.length === 0 || (flags & 67108864) !== 0) return;
	/** @type {DerivedRecord | undefined} */
	var record;
	var ac = abort_signals_used ? derived.ac : null;
	var live = ac !== null && current_batch !== null && current_batch.is_fork && !ac.signal.aborted;
	for (var batch = first_batch; batch !== null; batch = batch.next) if (batch !== view_batch && !batch.records?.has(derived)) {
		if (ac === null || live || supersedes(current_batch, batch)) {
			record ??= {
				deps: derived.deps,
				dv: dv.slice(),
				v: derived.v,
				wv: derived.wv,
				e: (flags & ERROR_VALUE) !== 0
			};
			(batch.records ??= /* @__PURE__ */ new Map()).set(derived, record);
		}
	}
	if (live && record !== void 0) {
		record.ac = ac;
		derived.ac = null;
	}
}
/**
* The version of `signal` that the current run saw. Recording it never evaluates anything. A derived that
* isn't in the view's cache anymore was invalidated by a write during the run — the run then doesn't count
* as having seen its current version, just like in the real world, where a derived that changes during the
* run gets a new version only once it is evaluated again. A derived that was disconnected when the run read
* it can't be cached: the run remembers the version it read instead (see `view_read_versions`)
* @param {Value} signal
*/
function seen_version(signal) {
	if (batch_values === null) return signal.wv;
	if ((signal.f & 2) !== 0) {
		var cached = view_cache.get(signal);
		if (cached !== void 0) return cached.wv;
		return view_read_versions?.get(signal) ?? -1;
	}
	return (batch_values.get(signal) ?? signal).wv;
}
/**
* Reuse the version of an equal value in the batch's previous run, then the global value,
* or allocate a new one. Errors always get a new version
* @param {Derived} derived
* @param {Batch} batch
* @param {any} value
* @param {boolean} error
*/
function derived_version(derived, batch, value, error) {
	if (!error) {
		var previous = batch.get_record(derived);
		if (previous !== void 0 && !previous.e && derived.equals.call(previous, value)) return previous.wv;
		if ((derived.f & 8388608) === 0 && derived.equals(value)) return derived.wv;
	}
	return increment_write_version(true);
}
/**
* Make the record a batch holds of `reaction` its global state, e.g. because the batch
* committed, which makes its results the real-world ones (for a derived, that includes its value)
* @param {Reaction} reaction
* @param {BatchRecord} record
*/
function promote_record(reaction, record) {
	reaction.deps = record.deps;
	reaction.dv = (reaction.f & 2) !== 0 ? record.dv.slice() : record.dv;
	if ((reaction.f & 2) !== 0) {
		var derived = reaction;
		derived.v = record.v;
		derived.wv = record.wv;
		derived.f = (record.e ? derived.f | ERROR_VALUE : derived.f & ~ERROR_VALUE) & ~ASSIGNED;
		update_derived_status(derived);
	}
	if (abort_signals_used) abort_signal(reaction.ac);
	reaction.ac = record.ac ?? null;
	record.ac = null;
}
/** @param {Reaction} reaction */
function has_batch_record(reaction) {
	for (var batch = first_batch; batch !== null; batch = batch.next) if (batch.records?.has(reaction)) return true;
	return false;
}
/**
* Remove the edges of an effect that only runs no batch holds anymore needed (because the batch committed and
* its record was promoted, or because it was dropped), once no batch holds a record of it, so that its edges are
* what its global run read again. `update_record` only prunes edges in global runs,
* which block and async effects hardly ever have: they run in batches.
* (Not for deriveds: their edges also notify the reactions that read the value of a record that was dropped. They
* are pruned by their next global run)
* @param {Reaction} effect
*/
function prune_edges(effect) {
	var edges = effect.edges;
	var deps = effect.deps;
	if (edges === deps || has_batch_record(effect)) return;
	for (var dep of edges) if (deps === null || !includes.call(deps, dep)) remove_reaction(effect, dep);
	effect.edges = deps;
}
/**
* Connect a reaction outside its normal dependency update, without duplicating subscriptions
* @param {Value} signal
* @param {Reaction} reaction
*/
function add_reaction(signal, reaction) {
	var reactions = signal.reactions ??= [];
	if (!includes.call(reactions, reaction)) reactions.push(reaction);
}
/**
* @template V
* @param {Reaction} signal
* @param {Value<V>} dependency
* @returns {void}
*/
function remove_reaction(signal, dependency) {
	let reactions = dependency.reactions;
	if (reactions !== null) {
		var index = index_of.call(reactions, signal);
		if (index !== -1) {
			var new_length = reactions.length - 1;
			if (new_length === 0) reactions = dependency.reactions = null;
			else {
				reactions[index] = reactions[new_length];
				reactions.pop();
			}
		}
	}
	if (reactions === null && (dependency.f & 2) !== 0 && (new_deps === null || !includes.call(new_deps, dependency))) {
		var derived = dependency;
		if ((derived.f & 512) !== 0) {
			derived.f ^= 512;
			view_cache?.delete(derived);
		}
		if (derived.v !== UNINITIALIZED) update_derived_status(derived);
		if (abort_signals_used && abort_all(derived)) {
			invalidate_derived_checks();
			set_signal_status(derived, DIRTY);
			derived.dv = null;
			for (var b = first_batch; b !== null; b = b.next) b.records?.delete(derived);
			view_cache?.delete(derived);
		}
		freeze_derived_effects(derived);
		remove_reactions(derived);
	}
}
/**
* @param {Reaction} signal
* @returns {void}
*/
function remove_reactions(signal) {
	var dependencies = signal.edges;
	if (dependencies === null) return;
	for (var i = 0; i < dependencies.length; i++) remove_reaction(signal, dependencies[i]);
}
/**
* @param {Effect} effect
* @returns {void}
*/
function update_effect(effect) {
	var flags = effect.f;
	if ((flags & 16384) !== 0) return;
	set_signal_status(effect, CLEAN);
	var previous_effect = active_effect;
	active_effect = effect;
	try {
		if ((flags & 16777232) !== 0) destroy_block_effect_children(effect);
		else destroy_effect_children(effect);
		execute_effect_teardown(effect);
		if ((effect.f & 16384) !== 0) return;
		var teardown = update_reaction(effect);
		effect.teardown = typeof teardown === "function" ? teardown : null;
		if ((flags & 96) === 0) effect.wv = write_version;
	} finally {
		active_effect = previous_effect;
	}
}
/**
* Returns a promise that resolves once any pending state changes have been applied.
* @returns {Promise<void>}
*/
async function tick() {
	await Promise.resolve();
	flushSync();
}
/**
* @template V
* @param {Value<V>} signal
* @returns {V}
*/
function get(signal) {
	var flags = signal.f;
	var is_derived = (flags & 2) !== 0;
	var should_connect = false;
	captured_signals?.add(signal);
	/** The reaction that reads `signal` after an `await`, if any */
	var late_reader = null;
	if (active_reaction !== null && !untracking) {
		if (!(active_effect !== null && (active_effect.f & 16384) !== 0) && (current_sources === null || !current_sources.has(signal))) {
			should_connect = is_derived && (signal.f & 512) === 0 && (active_reaction.f & 512) !== 0;
			var deps = active_reaction.deps;
			if ((active_reaction.f & 2097152) !== 0) {
				if (signal.rv < read_version) {
					signal.rv = read_version;
					if (new_deps === null && deps !== null && deps[skipped_deps] === signal) skipped_deps++;
					else if (new_deps === null) new_deps = [signal];
					else new_deps.push(signal);
				}
			} else {
				late_reader = active_reaction;
				var edges = active_reaction.edges;
				if (edges === null || !includes.call(edges, signal)) active_reaction.edges = edges === null ? [signal] : [...edges, signal];
				add_reaction(signal, active_reaction);
			}
		}
	}
	if (is_destroying_effect && !is_eager) {
		var held = teardown_view(signal);
		if (held !== void 0) {
			if (held.e) throw held.v;
			return held.v;
		}
	}
	/**
	* The value (and version) as the active view of the world sees it, if it differs from the real
	* world — for a derived, this is the derived itself if its global state applies (see `get_view`)
	* @type {{ v: any, wv: number, e?: boolean } | undefined}
	*/
	var view;
	if (is_derived) {
		var derived = signal;
		var is_new = (derived.f & REACTION_RAN) === 0;
		if (should_connect) derived.f |= 512;
		if ((flags & 512) === 0 && !is_new && checked_deps === 0) {
			checked_deps = 1;
			try {
				if (batch_values === null) update_derived(derived);
				else view = get_view(derived);
			} finally {
				end_derived_checks();
			}
		} else if (batch_values === null) update_derived(derived);
		else view = get_view(derived);
		if (view !== void 0 && (derived.f & 512) === 0 && active_reaction !== null && !untracking && (active_reaction.f & 2097152) !== 0) {
			var seen = (view_read_versions ??= /* @__PURE__ */ new Map()).get(derived);
			view_read_versions.set(derived, seen === void 0 || seen === view.wv ? view.wv : -1);
		}
		if (should_connect && !is_new) {
			unfreeze_derived_effects(derived);
			reconnect(derived);
		}
	} else if (batch_values !== null) view = batch_values.get(signal);
	if (late_reader !== null) record_late_read(late_reader, signal, view === void 0 ? signal.wv : view.wv);
	if (view !== void 0 && view !== signal) {
		if (view.e) throw view.v;
		return view.v;
	}
	if ((signal.f & 8388608) !== 0) throw signal.v;
	return signal.v;
}
/**
* Record that `reaction` read `signal` (with the given version) after an `await`, i.e. after
* its run — as part of the record of that run
* @param {Reaction} reaction
* @param {Value} signal
* @param {number} version
*/
function record_late_read(reaction, signal, version) {
	var run = run_of(reaction);
	var deps = run.deps;
	if (run.dv !== null && (deps === null || !includes.call(deps, signal))) {
		run.deps = deps === null ? [signal] : [...deps, signal];
		run.dv.push(version);
	}
}
/**
* (Re)connect a disconnected derived, so that it is notified
* of changes in `mark_reactions`
* @param {Derived} derived
*/
function reconnect(derived) {
	derived.f |= 512;
	if (derived.edges === null) return;
	for (const dep of derived.edges) {
		add_reaction(dep, derived);
		if ((dep.f & 2) !== 0 && (dep.f & 512) === 0) {
			unfreeze_derived_effects(dep);
			reconnect(dep);
		}
	}
}
/**
* The value of `signal` in the view of the world of the running teardown, if it differs from the active one:
* teardowns revert the writes that caused them, apart from their own (see `TeardownContext`). Deriveds always
* get one, since their runs in a teardown only belong to it, and it is cached until the view changes:
* - a value written to the derived, while none of its dependencies is written after it (like in `get_view`)
* - its global run, if its dependencies still have the versions that run read
* - otherwise a new run (see `update_dependencies`), which keeps the version of the value it replaces if equal
* @param {Value} signal
* @returns {BatchValue | undefined}
*/
function teardown_view(signal) {
	var written = signal.wv > teardown_version ? void 0 : teardown_context?.reverted_values.get(signal);
	if ((signal.f & 2) === 0) return written;
	var derived = signal;
	var cache = (teardown_context ?? push_teardown_context()).derived_cache;
	var record = cache.get(derived);
	if (record !== void 0) return record;
	var held = written ?? batch_values?.get(derived);
	var assigned = held === void 0 ? (derived.f & ASSIGNED) !== 0 : held.assigned;
	var dv = held === void 0 && !assigned ? derived.dv : null;
	var deps = derived.deps ?? [];
	var holds = assigned || dv !== null;
	var length = dv?.length ?? deps.length;
	held ??= {
		v: derived.v,
		wv: derived.wv,
		e: (derived.f & ERROR_VALUE) !== 0,
		assigned: (derived.f & ASSIGNED) !== 0
	};
	for (var i = 0; holds && i < length; i++) {
		var version = teardown_version_of(deps[i]);
		holds = dv === null ? version <= held.wv : version === dv[i];
	}
	if (holds) record = held;
	else {
		execute_derived(derived);
		record = teardown_run;
		if (held.wv < record.wv && !held.e && !record.e && derived.equals.call(held, record.v)) record.wv = held.wv;
	}
	cache.set(derived, record);
	return record;
}
/**
* The version of `signal` in the view of the world of the running teardown
* @param {Value} signal
*/
function teardown_version_of(signal) {
	return (teardown_view(signal) ?? batch_values?.get(signal) ?? signal).wv;
}
/**
* When used inside a [`$derived`](https://svelte.dev/docs/svelte/$derived) or [`$effect`](https://svelte.dev/docs/svelte/$effect),
* any state read inside `fn` will not be treated as a dependency.
*
* ```ts
* $effect(() => {
*   // this will run when `data` changes, but not when `time` changes
*   save(data, {
*     timestamp: untrack(() => time)
*   });
* });
* ```
* @template T
* @param {() => T} fn
* @returns {T}
*/
function untrack(fn) {
	var previous_untracking = untracking;
	try {
		untracking = true;
		return fn();
	} finally {
		untracking = previous_untracking;
	}
}
/**
* The value of a source in the active batch (which inside a fork differs from `source.v`)
* @template T
* @param {Source<T>} source
* @returns {T}
*/
function batch_value(source) {
	return (batch_values?.get(source) ?? source).v;
}
/**
* What `get(source)` returns, without tracking it: a teardown sees the value from before the flush
* @template T
* @param {Source<T>} source
* @returns {T}
*/
function observed_value(source) {
	return ((is_destroying_effect && !is_eager && source.wv <= teardown_version ? teardown_context?.reverted_values.get(source) : void 0) ?? batch_values?.get(source) ?? source).v;
}
/**
* @template T
* @param {T} value
* @returns {T}
*/
function proxy(value) {
	if (typeof value !== "object" || value === null || STATE_SYMBOL in value || COMPONENT_SYMBOL in value) return value;
	const prototype = get_prototype_of(value);
	if (prototype !== object_prototype && prototype !== array_prototype) return value;
	/** @type {Map<any, Source<any>>} */
	var sources = /* @__PURE__ */ new Map();
	var is_proxied_array = is_array(value);
	var version = /* @__PURE__ */ state(0);
	var stack = null;
	var parent_version = update_version;
	/**
	* Executes the proxy in the context of the reaction it was originally created in, if any
	* @template T
	* @param {() => T} fn
	*/
	var with_parent = (fn) => {
		if (update_version === parent_version) return fn();
		var reaction = active_reaction;
		var version = update_version;
		set_active_reaction(null);
		set_update_version(parent_version);
		var result = fn();
		set_active_reaction(reaction);
		set_update_version(version);
		return result;
	};
	if (is_proxied_array) sources.set("length", /* @__PURE__ */ state(
		/** @type {any[]} */
		value.length,
		stack
	));
	/**
	* Preserve an untouched property's value before mutating it, even if it cannot be proxied.
	* @param {string | symbol} prop
	* @param {PropertyDescriptor | undefined} descriptor
	*/
	var initial_source = (prop, descriptor) => with_parent(() => {
		var value = descriptor?.writable ? descriptor.value : UNINITIALIZED;
		var s = /* @__PURE__ */ state(value, stack);
		try {
			s.v = proxy(value);
		} catch {}
		return s;
	});
	return new Proxy(value, {
		defineProperty(_, prop, descriptor) {
			if (!("value" in descriptor) || descriptor.configurable === false || descriptor.enumerable === false || descriptor.writable === false) state_descriptors_fixed();
			check_mutation(version);
			var s = sources.get(prop);
			if (s === void 0) with_parent(() => {
				var s = /* @__PURE__ */ state(descriptor.value, stack);
				sources.set(prop, s);
				return s;
			});
			else unchecked_set(s, descriptor.value, true);
			return true;
		},
		deleteProperty(target, prop) {
			check_mutation(version);
			var s = sources.get(prop);
			if (s === void 0 && prop in target) {
				s = initial_source(prop, get_descriptor(target, prop));
				sources.set(prop, s);
			}
			if (s !== void 0) {
				unchecked_set(s, UNINITIALIZED);
				unchecked_increment(version);
			}
			return true;
		},
		get(target, prop, receiver) {
			if (prop === STATE_SYMBOL) return value;
			var s = sources.get(prop);
			var exists = prop in target;
			if (s === void 0 && (!exists || get_descriptor(target, prop)?.writable)) {
				s = with_parent(() => {
					return /* @__PURE__ */ state(proxy(exists ? target[prop] : UNINITIALIZED), stack);
				});
				sources.set(prop, s);
			}
			if (s !== void 0) {
				var v = get(s);
				return v === UNINITIALIZED ? void 0 : v;
			}
			return Reflect.get(target, prop, receiver);
		},
		getOwnPropertyDescriptor(target, prop) {
			this.has?.(target, prop);
			var descriptor = Reflect.getOwnPropertyDescriptor(target, prop);
			var s = sources.get(prop);
			if (s !== void 0) {
				var value = get(s);
				if (value === UNINITIALIZED) return;
				if (descriptor && "value" in descriptor) descriptor.value = value;
				else return {
					enumerable: true,
					configurable: true,
					value,
					writable: true
				};
			}
			return descriptor;
		},
		has(target, prop) {
			if (prop === STATE_SYMBOL) return true;
			var s = sources.get(prop);
			var has = s === void 0 && Reflect.has(target, prop);
			if (s !== void 0 || (active_effect !== null || active_reaction !== null) && (!has || get_descriptor(target, prop)?.writable)) {
				if (s === void 0) {
					s = with_parent(() => {
						return /* @__PURE__ */ state(has ? proxy(target[prop]) : UNINITIALIZED, stack);
					});
					sources.set(prop, s);
				}
				return get(s) !== UNINITIALIZED;
			}
			return has;
		},
		set(target, prop, value, receiver) {
			check_mutation(version);
			var s = sources.get(prop);
			var has = prop in target;
			if (is_proxied_array && prop === "length") for (var i = value; i < batch_value(s); i += 1) {
				var other_s = sources.get(i + "");
				if (other_s === void 0 && i in target) {
					other_s = initial_source(i + "", get_descriptor(target, i));
					sources.set(i + "", other_s);
				}
				if (other_s !== void 0) unchecked_set(other_s, UNINITIALIZED);
			}
			var descriptor = get_descriptor(target, prop);
			if (s === void 0) {
				if (!has || descriptor?.writable) {
					s = initial_source(prop, descriptor);
					unchecked_set(s, proxy(value));
					sources.set(prop, s);
				}
			} else {
				has = batch_value(s) !== UNINITIALIZED;
				var p = with_parent(() => proxy(value));
				unchecked_set(s, p);
			}
			if (descriptor?.set) descriptor.set.call(receiver, value);
			if (!has) {
				if (is_proxied_array && typeof prop === "string") {
					var ls = sources.get("length");
					var n = Number(prop);
					if (Number.isInteger(n) && n >= batch_value(ls)) unchecked_set(ls, n + 1);
				}
				unchecked_increment(version);
			}
			return true;
		},
		ownKeys(target) {
			get(version);
			var own_keys = Reflect.ownKeys(target).filter((key) => {
				var source = sources.get(key);
				return source === void 0 || observed_value(source) !== UNINITIALIZED;
			});
			for (var [key, source] of sources) if (observed_value(source) !== UNINITIALIZED && !(key in target)) own_keys.push(key);
			return own_keys;
		},
		setPrototypeOf() {
			state_prototype_fixed();
		}
	});
}
/**
* @param {any} value
*/
function get_proxied_value(value) {
	try {
		if (value !== null && typeof value === "object" && STATE_SYMBOL in value) return value[STATE_SYMBOL];
	} catch {}
	return value;
}
/**
* @param {any} a
* @param {any} b
*/
function is(a, b) {
	return Object.is(get_proxied_value(a), get_proxied_value(b));
}
// ../../node_modules/svelte/src/internal/client/dom/operations.js
/** @import { Effect, TemplateNode } from '#client' */
/** @import { Renderer } from '../custom-renderer/types.js' */
/** @type {Window} */
var $window;
/** @type {() => Node | null} */
var first_child_getter = invalid_bundler_config;
/** @type {() => Node | null} */
var next_sibling_getter = invalid_bundler_config;
/**
* Initialize these lazily to avoid issues when using the runtime in a server context
* where these globals are not available while avoiding a separate server entry point
*/
function init_operations() {
	if ($window !== void 0) return;
	$window = window;
	var element_prototype = Element.prototype;
	var node_prototype = Node.prototype;
	var text_prototype = Text.prototype;
	first_child_getter = get_descriptor(node_prototype, "firstChild").get;
	next_sibling_getter = get_descriptor(node_prototype, "nextSibling").get;
	if (is_extensible(element_prototype)) {
		/** @type {any} */ element_prototype[CLASS_CACHE] = void 0;
		/** @type {any} */ element_prototype[ATTRIBUTES_CACHE] = null;
		/** @type {any} */ element_prototype[STYLE_CACHE] = void 0;
		element_prototype.__e = void 0;
	}
	if (is_extensible(text_prototype))
 /** @type {any} */ text_prototype[TEXT_CACHE] = void 0;
}
/**
* Creates a text node with the given content. To mark a position, use `create_anchor` instead,
* and to create an empty text node while hydrating, use `create_hydration_text`
* @param {string} value
* @returns {Text}
*/
function create_text(value) {
	if (current_renderer) return current_renderer.createText(value);
	return document.createTextNode(value);
}
/**
* Creates the text node of an `{expression}` that was empty during SSR, so there was no text
* node to hydrate. Only use this while hydrating: elsewhere, an empty text node is an anchor,
* which should be created with `create_anchor`
* @returns {Text}
*/
function create_hydration_text() {
	if (current_renderer) return current_renderer.createText("");
	return document.createTextNode("");
}
/**
* Creates a node that only marks a position. In the DOM this is an empty text node; with a
* custom renderer it's an empty comment, so that renderers can treat every comment as
* plumbing and every text node as content
* @returns {Text}
*/
function create_anchor() {
	if (current_renderer) return current_renderer.createComment("");
	return document.createTextNode("");
}
/**
* @template {Node} N
* @param {N} node
*/
/*@__NO_SIDE_EFFECTS__*/
function get_first_child(node) {
	if (current_renderer) return current_renderer.getFirstChild(node);
	return first_child_getter.call(node);
}
/**
* @template {Node} N
* @param {N} node
*/
/*@__NO_SIDE_EFFECTS__*/
function get_next_sibling(node) {
	if (current_renderer) return current_renderer.getNextSibling(node);
	return next_sibling_getter.call(node);
}
/**
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @template {Node} N
* @param {N} node
* @param {boolean} is_text
* @returns {TemplateNode | null}
*/
function child(node, is_text) {
	if (!hydrating) return /* @__PURE__ */ get_first_child(node);
	var child = /* @__PURE__ */ get_first_child(hydrate_node);
	if (child === null) child = append_child(hydrate_node, create_hydration_text());
	else if (is_text && node_type(child) !== 3) {
		var text = create_hydration_text();
		insert_before(child, text);
		set_hydrate_node(text);
		return text;
	}
	if (is_text) merge_text_nodes(child);
	set_hydrate_node(child);
	return child;
}
/**
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @param {TemplateNode} node
* @param {boolean} [is_text]
* @returns {TemplateNode | null}
*/
function first_child(node, is_text = false) {
	if (!hydrating) {
		var first = /* @__PURE__ */ get_first_child(node);
		if (is_comment(first) && get_node_value(first) === "") return /* @__PURE__ */ get_next_sibling(first);
		return first;
	}
	if (is_text) {
		if (node_type(hydrate_node) !== 3) {
			var text = create_hydration_text();
			if (hydrate_node) insert_before(hydrate_node, text);
			set_hydrate_node(text);
			return text;
		}
		merge_text_nodes(hydrate_node);
	}
	return hydrate_node;
}
/**
* `child`, for the very common case of an element with exactly one child. Resetting the
* hydration cursor is part of the same step, so the compiler doesn't have to emit a
* separate `reset` call for every `<p>{text}</p>` in an app.
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @param {TemplateNode} node
* @param {boolean} [is_text]
* @returns {TemplateNode | null}
*/
function only_child(node, is_text = false) {
	if (!hydrating) return /* @__PURE__ */ get_first_child(node);
	var first = child(node, is_text);
	reset(node);
	return first;
}
/**
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @param {TemplateNode} node
* @param {number} count
* @param {boolean} is_text
* @returns {TemplateNode | null}
*/
function sibling(node, count = 1, is_text = false) {
	let next_sibling = hydrating ? hydrate_node : node;
	var last_sibling;
	while (count--) {
		last_sibling = next_sibling;
		next_sibling = /* @__PURE__ */ get_next_sibling(next_sibling);
	}
	if (!hydrating) return next_sibling;
	if (is_text) {
		if (node_type(next_sibling) !== 3) {
			var text = create_hydration_text();
			if (next_sibling === null) {
				if (last_sibling) insert_after(last_sibling, text);
			} else insert_before(next_sibling, text);
			set_hydrate_node(text);
			return text;
		}
		merge_text_nodes(next_sibling);
	}
	set_hydrate_node(next_sibling);
	return next_sibling;
}
/**
* @template {Node} N
* @param {N} node
* @returns {void}
*/
function clear_text_content(node) {
	if (current_renderer) {
		var child = current_renderer.getFirstChild(node);
		while (child !== null) {
			var next = current_renderer.getNextSibling(child);
			current_renderer.remove(child);
			child = next;
		}
		return;
	}
	node.textContent = "";
}
/**
* Returns `true` if we're updating the current block, for example `condition` in
* an `{#if condition}` block just changed. In this case, the branch should be
* appended (or removed) at the same time as other updates within the
* current `<svelte:boundary>`
*/
function should_defer_append() {
	if (eager_block_writes === null) return false;
	return (active_effect.f & REACTION_RAN) !== 0;
}
/**
* Branching here is intentional and load-bearing for perf. `createElement(tag)`
* hits a fast path in Blink that `createElementNS(NAMESPACE_HTML, tag)` doesn't,
* and passing an explicit `undefined` as the trailing options arg measurably
* slows both APIs. Funnelling every case through a single `createElementNS(ns,
* tag, options)` call would be smaller but slower on the HTML path.
*
* @template {keyof HTMLElementTagNameMap | string} T
* @param {T} tag
* @param {string} [namespace]
* @param {string} [is]
* @returns {T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element}
*/
function create_element(tag, namespace, is) {
	if (current_renderer) return current_renderer.createElement(tag);
	if (namespace == null || namespace === "http://www.w3.org/1999/xhtml") return is ? document.createElement(tag, { is }) : document.createElement(tag);
	return is ? document.createElementNS(namespace, tag, { is }) : document.createElementNS(namespace, tag);
}
function create_fragment() {
	if (current_renderer) return current_renderer.createFragment();
	return document.createDocumentFragment();
}
/**
* @param {string} data
* @returns
*/
function create_comment(data = "") {
	if (current_renderer) return current_renderer.createComment(data);
	return document.createComment(data);
}
/**
* @param {Element} element
* @param {string} key
* @param {string} value
* @returns
*/
function set_attribute$1(element, key, value = "") {
	if (current_renderer) {
		current_renderer.setAttribute(element, key, value);
		return;
	}
	if (key.startsWith("xlink:")) {
		element.setAttributeNS("http://www.w3.org/1999/xlink", key, value);
		return;
	}
	return element.setAttribute(key, value);
}
/**
* Browsers split text nodes larger than 65536 bytes when parsing.
* For hydration to succeed, we need to stitch them back together
* @param {Text} text
*/
function merge_text_nodes(text) {
	if (current_renderer) return;
	if (text.nodeValue.length < 65536) return;
	let next = text.nextSibling;
	while (next !== null && node_type(next) === 3) {
		next.remove();
		/** @type {string} */ text.nodeValue += next.nodeValue;
		next = text.nextSibling;
	}
}
/**
* @param {TemplateNode | null} node
* @returns {node is Comment}
*/
function is_comment(node) {
	if (current_renderer) return !!node && node_type(node) === 8;
	return node instanceof Comment;
}
/**
* @param {Node | null | undefined} node
*/
function node_type(node) {
	if (node == null) return void 0;
	if (current_renderer) return CUSTOM_RENDERER_NODE_TYPE_MAP[current_renderer.getNodeType(node)];
	return node.nodeType;
}
/**
* @param {Node} node
* @returns {string}
*/
function node_name(node) {
	if (current_renderer) return "";
	return node.nodeName;
}
/**
* @param {Node} node
* @returns {TemplateNode | null}
*/
function get_last_child(node) {
	if (current_renderer) return current_renderer.getLastChild(node);
	return node.lastChild;
}
/**
* @param {Node} node
* @returns {TemplateNode | null}
*/
function get_parent_node(node) {
	if (current_renderer) return current_renderer.getParent(node);
	return node.parentNode;
}
/**
* @param {Node} parent
* @param {Node} child
* @returns {Node}
*/
function append_child(parent, child) {
	if (current_renderer) {
		current_renderer.insert(parent, child, null);
		return child;
	}
	return parent.appendChild(child);
}
/**
* Insert `new_node` before `ref_node` (equivalent to `ref_node.before(new_node)`)
* @param {ChildNode} ref_node
* @param {Node} new_node
*/
function insert_before(ref_node, new_node) {
	if (current_renderer) {
		var parent = current_renderer.getParent(ref_node);
		current_renderer.insert(parent, new_node, ref_node);
		return;
	}
	ref_node.before(new_node);
}
/**
* Insert `new_node` after `ref_node` (equivalent to `ref_node.after(new_node)`)
* @param {ChildNode} ref_node
* @param {Node} new_node
*/
function insert_after(ref_node, new_node) {
	if (current_renderer) {
		var parent = current_renderer.getParent(ref_node);
		var next = current_renderer.getNextSibling(ref_node);
		current_renderer.insert(parent, new_node, next);
		return;
	}
	ref_node.after(new_node);
}
/**
* @param {ChildNode} node
*/
function remove_node(node) {
	if (current_renderer) {
		current_renderer.remove(node);
		return;
	}
	node.remove();
}
/**
* @param {Node} parent
* @param {ChildNode} child
* @returns {ChildNode}
*/
function remove_child(parent, child) {
	if (current_renderer) {
		current_renderer.remove(child);
		return child;
	}
	return parent.removeChild(child);
}
/**
* @param {Node} node
* @param {string} value
*/
function set_node_value(node, value) {
	if (current_renderer) {
		current_renderer.setText(node, value);
		return;
	}
	node.nodeValue = value;
}
/**
* @param {Node} node
* @returns {string | null}
*/
function get_node_value(node) {
	if (current_renderer) return current_renderer.getText(node);
	return node.nodeValue;
}
/**
* Passes a value the DOM keeps as a property (`value`, `checked`, etc.) to a custom renderer as-is,
* or removes the attribute when it is `null` or `undefined`, like any other attribute
* @param {Renderer<any>} renderer
* @param {Element} element
* @param {string} name
* @param {any} value
*/
function set_renderer_property(renderer, element, name, value) {
	if (value == null) renderer.removeAttribute(element, name);
	else renderer.setAttribute(element, name, value);
}
/**
* Sets the `value` property on an element. For custom renderers, uses `setAttribute`.
* @param {Element} element
* @param {any} value
*/
function set_element_value(element, value) {
	if (current_renderer) {
		set_renderer_property(current_renderer, element, "value", value);
		return;
	}
	element.value = value ?? "";
}
/**
* Sets the `checked` property on an element. For custom renderers, uses `setAttribute`.
* @param {Element} element
* @param {boolean} checked
*/
function set_element_checked(element, checked) {
	if (current_renderer) {
		set_renderer_property(current_renderer, element, "checked", checked);
		return;
	}
	element.checked = checked;
}
/**
* Sets the `defaultValue` property on an element without affecting the current `value`.
* For custom renderers, uses `setAttribute` on `defaultValue`.
* @param {Element} element
* @param {string} value
*/
function set_element_default_value(element, value) {
	if (current_renderer) {
		set_renderer_property(current_renderer, element, "defaultValue", value);
		return;
	}
	const existing_value = element.value;
	element.defaultValue = value;
	element.value = existing_value;
}
/**
* Sets the `defaultChecked` property on an element without affecting the current `checked` state.
* For custom renderers, uses `setAttribute` on `defaultChecked`.
* @param {Element} element
* @param {boolean} checked
*/
function set_element_default_checked(element, checked) {
	if (current_renderer) {
		set_renderer_property(current_renderer, element, "defaultChecked", checked);
		return;
	}
	const existing_value = element.checked;
	element.defaultChecked = checked;
	element.checked = existing_value;
}
/**
* @param {Element} element
* @param {string} name
* @returns {string | null}
*/
function get_attribute(element, name) {
	if (current_renderer) return current_renderer.getAttribute(element, name);
	return element.getAttribute(name);
}
/**
* @param {Element} element
* @param {string} name
*/
function remove_attribute(element, name) {
	if (current_renderer) {
		current_renderer.removeAttribute(element, name);
		return;
	}
	element.removeAttribute(name);
}
/**
* @param {Element} element
* @param {string} name
* @returns {boolean}
*/
function has_attribute(element, name) {
	if (current_renderer) return current_renderer.hasAttribute(element, name);
	return element.hasAttribute(name);
}
/**
* @param {Element} element
* @param {string} value
*/
function set_inner_html(element, value) {
	if (current_renderer) custom_renderer_unsupported_operation("innerHTML");
	element.innerHTML = value;
}
/**
* @param {Node} node
* @param {boolean} deep
* @returns {Node}
*/
function import_node(node, deep) {
	if (current_renderer) custom_renderer_unsupported_operation("importNode");
	return document.importNode(node, deep);
}
/**
* @param {EventTarget} target
* @param {string} type
* @param {EventListenerOrEventListenerObject} handler
* @param {boolean | AddEventListenerOptions} [options]
*/
function add_event_listener(target, type, handler, options) {
	if (current_renderer) {
		current_renderer.addEventListener(target, type, handler, options);
		return;
	}
	target.addEventListener(type, handler, options);
}
/**
* @param {EventTarget} target
* @param {string} type
* @param {EventListenerOrEventListenerObject} handler
* @param {boolean | EventListenerOptions} [options]
*/
function remove_event_listener(target, type, handler, options) {
	if (current_renderer) {
		current_renderer.removeEventListener(target, type, handler, options);
		return;
	}
	target.removeEventListener(type, handler, options);
}
/**
* @param {HTMLElement} element
* @param {string} property
* @param {string} value
* @param {string} [priority]
*/
function style_set_property(element, property, value, priority) {
	element.style.setProperty(property, value, priority);
}
/**
* @param {HTMLElement} element
* @param {string} property
*/
function style_remove_property(element, property) {
	element.style.removeProperty(property);
}
/**
* @param {HTMLElement} element
* @param {string} value
*/
function set_css_text(element, value) {
	if (current_renderer) {
		current_renderer.setAttribute(element, "style", value);
		return;
	}
	element.style.cssText = value;
}
/**
* @param {Element} element
* @param {string} name
* @param {boolean} force
*/
function class_list_toggle(element, name, force) {
	element.classList.toggle(name, force);
}
// ../../node_modules/svelte/src/internal/init-operations.js
init_operations();
// ../../node_modules/svelte/src/internal/disclose-version.js
if (typeof window !== "undefined") ((globalThis.__svelte ??= {}).v ??= /* @__PURE__ */ new Set()).add("5");
// ../../node_modules/svelte/src/utils.js
/**
* @param {string} name
*/
function is_capture_event(name) {
	return name.endsWith("capture") && name !== "gotpointercapture" && name !== "lostpointercapture";
}
/** List of Element events that will be delegated */
var DELEGATED_EVENTS = [
	"beforeinput",
	"click",
	"change",
	"dblclick",
	"contextmenu",
	"focusin",
	"focusout",
	"input",
	"keydown",
	"keyup",
	"mousedown",
	"mousemove",
	"mouseout",
	"mouseover",
	"mouseup",
	"pointerdown",
	"pointermove",
	"pointerout",
	"pointerover",
	"pointerup",
	"touchend",
	"touchmove",
	"touchstart"
];
/**
* Returns `true` if `event_name` is a delegated event
* @param {string} event_name
*/
function can_delegate_event(event_name) {
	return DELEGATED_EVENTS.includes(event_name);
}
/**
* Attributes that are boolean, i.e. they are present or not present.
*/
var DOM_BOOLEAN_ATTRIBUTES = [
	"allowfullscreen",
	"async",
	"autofocus",
	"autoplay",
	"checked",
	"controls",
	"default",
	"disabled",
	"formnovalidate",
	"indeterminate",
	"inert",
	"ismap",
	"loop",
	"multiple",
	"muted",
	"nomodule",
	"novalidate",
	"open",
	"playsinline",
	"readonly",
	"required",
	"reversed",
	"seamless",
	"selected",
	"webkitdirectory",
	"defer",
	"disablepictureinpicture",
	"disableremoteplayback"
];
/**
* @type {Record<string, string>}
* List of attribute names that should be aliased to their property names
* because they behave differently between setting them as an attribute and
* setting them as a property.
*/
var ATTRIBUTE_ALIASES = {
	formnovalidate: "formNoValidate",
	ismap: "isMap",
	nomodule: "noModule",
	playsinline: "playsInline",
	readonly: "readOnly",
	defaultvalue: "defaultValue",
	defaultchecked: "defaultChecked",
	srcobject: "srcObject",
	novalidate: "noValidate",
	allowfullscreen: "allowFullscreen",
	disablepictureinpicture: "disablePictureInPicture",
	disableremoteplayback: "disableRemotePlayback"
};
/**
* @param {string} name
*/
function normalize_attribute(name) {
	name = name.toLowerCase();
	return ATTRIBUTE_ALIASES[name] ?? name;
}
[...DOM_BOOLEAN_ATTRIBUTES];
/**
* Subset of delegated events which should be passive by default.
* These two are already passive via browser defaults on window, document and body.
* But since
* - we're delegating them
* - they happen often
* - they apply to mobile which is generally less performant
* we're marking them as passive by default for other elements, too.
*/
var PASSIVE_EVENTS = ["touchstart", "touchmove"];
/**
* Returns `true` if `name` is a passive event
* @param {string} name
*/
function is_passive_event(name) {
	return PASSIVE_EVENTS.includes(name);
}
/** List of elements that require raw contents and should not have SSR comments put in them */
var RAW_TEXT_ELEMENTS = [
	"textarea",
	"script",
	"style",
	"title"
];
/** @param {string} name */
function is_raw_text_element(name) {
	return RAW_TEXT_ELEMENTS.includes(name);
}
// ../../node_modules/svelte/src/internal/client/dom/elements/events.js
/**
* Used on elements, as a map of event type -> event handler,
* and on events themselves to track which element handled an event
*/
var event_symbol = Symbol("events");
var propagation_stopped_at = Symbol("propagation stopped at");
/** @type {Set<string>} */
var all_registered_events = /* @__PURE__ */ new Set();
/** @type {Set<(events: Array<string>) => void>} */
var root_event_handles = /* @__PURE__ */ new Set();
/**
* @param {string} event_name
* @param {EventTarget} dom
* @param {EventListener} [handler]
* @param {AddEventListenerOptions} [options]
*/
function create_event(event_name, dom, handler, options = {}) {
	var is_custom_renderer = current_renderer != null;
	/**
	* @this {EventTarget}
	* @param  {...any} args
	*/
	function target_handler(...args) {
		if (is_custom_renderer) return without_reactive_context(() => {
			return handler?.apply(this, args);
		});
		var event = args[0];
		if (!options.capture) handle_event_propagation.call(dom, event);
		if (options.capture || event[propagation_stopped_at] !== dom) return without_reactive_context(() => {
			return handler?.call(this, event);
		});
	}
	add_event_listener(dom, event_name, target_handler, options);
	return target_handler;
}
/**
* @param {string} event_name
* @param {Element} dom
* @param {EventListener} [handler]
* @param {boolean} [capture]
* @param {boolean} [passive]
* @returns {void}
*/
function event(event_name, dom, handler, capture, passive) {
	var options = {
		capture,
		passive
	};
	var target_handler = create_event(event_name, dom, handler, options);
	if (current_renderer == null && (dom === document.body || dom === window || dom === document || dom instanceof HTMLMediaElement)) teardown(() => {
		remove_event_listener(dom, event_name, target_handler, options);
	});
}
/**
* @param {string} event_name
* @param {Element} element
* @param {EventListener} [handler]
* @returns {void}
*/
function delegated(event_name, element, handler) {
	(element[event_symbol] ??= {})[event_name] = handler;
}
/**
* @param {Array<string>} events
* @returns {void}
*/
function delegate(events) {
	for (var i = 0; i < events.length; i++) all_registered_events.add(events[i]);
	for (var fn of root_event_handles) fn(events);
}
/**
* How many delegation roots are listening to each event type on each node
* @type {Map<EventTarget, Map<string, number>>}
*/
var delegated_listeners = /* @__PURE__ */ new Map();
/**
* Makes `target` a root for delegated events: listens on `target` and on `document`
* for every delegated event type, including types registered later, and dispatches
* them to the handlers set with `delegated(...)`. Used for `mount`/`hydrate` targets,
* and for DOM containers that DOM content is rendered into from a custom renderer.
*
* This always uses DOM methods directly (rather than renderer-aware operations),
* since it may be torn down while a custom renderer is active.
* @param {EventTarget} target
* @returns {() => void} stops listening
*/
function listen_to_delegated_events(target) {
	/** @type {Set<string>} */
	var registered_events = /* @__PURE__ */ new Set();
	/** @param {Array<string>} events */
	var event_handle = (events) => {
		for (var i = 0; i < events.length; i++) {
			var event_name = events[i];
			if (registered_events.has(event_name)) continue;
			registered_events.add(event_name);
			var passive = is_passive_event(event_name);
			for (const node of [target, document]) {
				var counts = delegated_listeners.get(node);
				if (counts === void 0) {
					counts = /* @__PURE__ */ new Map();
					delegated_listeners.set(node, counts);
				}
				var count = counts.get(event_name);
				if (count === void 0) {
					node.addEventListener(event_name, handle_event_propagation, { passive });
					counts.set(event_name, 1);
				} else counts.set(event_name, count + 1);
			}
		}
	};
	event_handle(array_from(all_registered_events));
	root_event_handles.add(event_handle);
	return () => {
		for (var event_name of registered_events) for (const node of [target, document]) {
			var counts = delegated_listeners.get(node);
			var count = counts.get(event_name);
			if (--count == 0) {
				node.removeEventListener(event_name, handle_event_propagation);
				counts.delete(event_name);
				if (counts.size === 0) delegated_listeners.delete(node);
			} else counts.set(event_name, count);
		}
		root_event_handles.delete(event_handle);
	};
}
var last_propagated_event = null;
var last_propagated_event_clear_scheduled = false;
/**
* @this {EventTarget}
* @param {Event} event
* @returns {void}
*/
function handle_event_propagation(event) {
	var handler_element = this;
	var was_stopped = event.cancelBubble;
	if (was_stopped && event[propagation_stopped_at] === handler_element) return;
	if (!was_stopped) delete event[propagation_stopped_at];
	var owner_document = handler_element.ownerDocument;
	var event_name = event.type;
	var path = event.composedPath?.() || [];
	var current_target = path[0] || event.target;
	last_propagated_event = event;
	if (!last_propagated_event_clear_scheduled) {
		last_propagated_event_clear_scheduled = true;
		setTimeout(() => {
			last_propagated_event_clear_scheduled = false;
			last_propagated_event = null;
		});
	}
	var path_idx = 0;
	var handled_at = last_propagated_event === event && event[event_symbol];
	if (handled_at) {
		var at_idx = path.indexOf(handled_at);
		if (at_idx !== -1 && (handler_element === document || handler_element === window)) {
			event[event_symbol] = handler_element;
			return;
		}
		var handler_idx = path.indexOf(handler_element);
		if (handler_idx === -1) return;
		if (at_idx <= handler_idx) path_idx = at_idx;
	}
	current_target = path[path_idx] || event.target;
	if (current_target === handler_element) return;
	define_property(event, "currentTarget", {
		configurable: true,
		get() {
			return current_target || owner_document;
		}
	});
	var previous_reaction = active_reaction;
	var previous_effect = active_effect;
	set_active_reaction(null);
	set_active_effect(null);
	try {
		/**
		* @type {unknown}
		*/
		var throw_error;
		/**
		* @type {unknown[]}
		*/
		var other_errors = [];
		while (current_target !== null) {
			if (current_target === handler_element) break;
			try {
				var delegated = current_target[event_symbol]?.[event_name];
				if (delegated != null && (!current_target.disabled || event.target === current_target)) delegated.call(current_target, event);
			} catch (error) {
				if (throw_error) other_errors.push(error);
				else throw_error = error;
			}
			if (event.cancelBubble) {
				if (!was_stopped) event[propagation_stopped_at] = handler_element;
				break;
			}
			path_idx++;
			current_target = path_idx < path.length ? path[path_idx] : null;
		}
		if (throw_error) {
			for (let error of other_errors) queueMicrotask(() => {
				throw error;
			});
			throw throw_error;
		}
	} finally {
		current_target = null;
		event[event_symbol] = handler_element;
		delete event.currentTarget;
		set_active_reaction(previous_reaction);
		set_active_effect(previous_effect);
	}
}
// ../../node_modules/svelte/src/internal/client/dom/reconciler.js
var policy = globalThis?.window?.trustedTypes && /* @__PURE__ */ globalThis.window.trustedTypes.createPolicy("svelte-trusted-html", { 
/** @param {string} html */
createHTML: (html) => {
	return html;
} });
/** @param {string} html */
function create_trusted_html(html) {
	return policy?.createHTML(html) ?? html;
}
/**
* @param {string} html
*/
function create_fragment_from_html(html) {
	var elem = create_element("template");
	set_inner_html(elem, create_trusted_html(html.replaceAll("<!>", "<!---->")));
	return elem.content;
}
// ../../node_modules/svelte/src/internal/client/dom/template.js
/** @import { Effect, EffectNodes, TemplateNode } from '#client' */
/** @import { TemplateStructure } from './types' */
/**
* @param {TemplateNode} start
* @param {TemplateNode | null} end
*/
function assign_nodes(start, end) {
	var effect = active_effect;
	if (effect.nodes === null) effect.nodes = {
		start,
		end,
		a: null,
		t: null
	};
}
/**
* @param {string} content
* @param {number} flags
* @returns {() => Node | Node[]}
*/
/*#__NO_SIDE_EFFECTS__*/
function from_html(content, flags) {
	var is_fragment = (flags & 1) !== 0;
	/** @type {Node} */
	var node;
	/**
	* Whether or not the first item is a text/element node. If not, we need to
	* create an additional comment node to act as `effect.nodes.start`
	*/
	var has_start = !content.startsWith("<!>");
	return () => {
		if (hydrating) {
			assign_nodes(hydrate_node, null);
			return hydrate_node;
		}
		if (node === void 0) {
			node = create_fragment_from_html(has_start ? content : "<!>" + content);
			if (!is_fragment) node = /* @__PURE__ */ get_first_child(node);
		}
		var clone = import_node(node, true);
		if (is_fragment) assign_nodes(/* @__PURE__ */ get_first_child(clone), get_last_child(clone));
		else assign_nodes(clone, clone);
		return clone;
	};
}
/**
* @param {string} content
* @param {number} flags
* @param {'svg' | 'math'} ns
* @returns {() => Node | Node[]}
*/
/*#__NO_SIDE_EFFECTS__*/
function from_namespace(content, flags, ns = "svg") {
	/**
	* Whether or not the first item is a text/element node. If not, we need to
	* create an additional comment node to act as `effect.nodes.start`
	*/
	var has_start = !content.startsWith("<!>");
	var is_fragment = (flags & 1) !== 0;
	var wrapped = `<${ns}>${has_start ? content : "<!>" + content}</${ns}>`;
	/** @type {Element | DocumentFragment} */
	var node;
	return () => {
		if (hydrating) {
			assign_nodes(hydrate_node, null);
			return hydrate_node;
		}
		if (!node) {
			var root = /* @__PURE__ */ get_first_child(create_fragment_from_html(wrapped));
			if (is_fragment) {
				node = create_fragment();
				while (/* @__PURE__ */ get_first_child(root)) append_child(node, /* @__PURE__ */ get_first_child(root));
			} else node = /* @__PURE__ */ get_first_child(root);
		}
		var clone = import_node(node, true);
		if (is_fragment) assign_nodes(/* @__PURE__ */ get_first_child(clone), get_last_child(clone));
		else assign_nodes(clone, clone);
		return clone;
	};
}
/**
* @param {string} content
* @param {number} flags
*/
/*#__NO_SIDE_EFFECTS__*/
function from_svg(content, flags) {
	return /* @__PURE__ */ from_namespace(content, flags, "svg");
}
/**
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @param {any} value
*/
function text(value = "") {
	if (!hydrating) {
		var t = create_text(value + "");
		assign_nodes(t, t);
		return t;
	}
	var node = hydrate_node;
	if (node_type(node) !== 3) {
		insert_before(node, node = create_hydration_text());
		set_hydrate_node(node);
	} else merge_text_nodes(node);
	assign_nodes(node, node);
	return node;
}
/**
* @returns {TemplateNode | DocumentFragment}
*/
function comment() {
	if (hydrating) {
		assign_nodes(hydrate_node, null);
		return hydrate_node;
	}
	var frag = create_fragment();
	var start = create_comment("");
	var anchor = create_anchor();
	append_child(frag, start);
	append_child(frag, anchor);
	assign_nodes(start, anchor);
	return frag;
}
/**
* Assign the created (or in hydration mode, traversed) dom elements to the current block
* and insert the elements into the dom (in client mode).
* @param {Text | Comment | Element} anchor
* @param {DocumentFragment | Element} dom
*/
function append(anchor, dom) {
	if (hydrating) {
		var effect = active_effect;
		if ((effect.f & 32768) === 0 || effect.nodes.end === null) effect.nodes.end = hydrate_node;
		hydrate_next();
		return;
	}
	if (anchor === null) return;
	insert_before(anchor, dom);
}
// ../../node_modules/svelte/src/internal/client/dom/blocks/boundary.js
/** @import { Effect, Source, TemplateNode, } from '#client' */
/**
* @typedef {{
* 	 onerror?: ((error: unknown, reset: () => void) => void) | null;
*   failed?: ((anchor: Node, error: () => unknown, reset: () => () => void) => void) | null;
*   pending?: ((anchor: Node) => void) | null;
* }} BoundaryProps
*/
var flags = EFFECT_TRANSPARENT | EFFECT_PRESERVED;
/**
* Whether a `<svelte:boundary>` was ever created (i.e. `boundary` was called). Until then every boundary is a
* root boundary created by `mount`/`hydrate` (which construct `Boundary` directly), which has neither `failed` nor
* `onerror`, so `Boundary#error` always rethrows and the error handling of `<svelte:boundary>` can be skipped.
* Since this is only assigned in `boundary`, bundlers treat it as `false` when that isn't bundled, and remove
* the error handling it guards from apps without `<svelte:boundary>`. It must be the first operand of those
* guards so that they can be folded away
*/
var boundaries_used = false;
var Boundary = class {
	/** @type {Boundary | null} */
	parent;
	is_pending = false;
	/**
	* API-level transformError transform function. Transforms errors before they reach the `failed` snippet.
	* Inherited from parent boundary, or defaults to identity.
	* @type {(error: unknown) => unknown}
	*/
	transform_error;
	/** @type {TemplateNode} */
	#anchor;
	/** @type {TemplateNode | null} */
	#hydrate_open = hydrating ? hydrate_node : null;
	/** @type {BoundaryProps} */
	#props;
	/** @type {((anchor: Node) => void)} */
	#children;
	/** @type {Effect} */
	#effect;
	/** @type {Effect | null} */
	#main_effect = null;
	/** @type {Effect | null} */
	#pending_effect = null;
	/** @type {Effect | null} */
	#failed_effect = null;
	/** @type {DocumentFragment | null} */
	#offscreen_fragment = null;
	/**
	* The number of pending async deriveds/expressions. Public so that `pending()` can
	* create the `effect_pending` source with the current count
	*/
	local_pending_count = 0;
	#pending_count_update_queued = false;
	/**
	* User effects created inside this boundary. They will run when the boundary is revealed
	* @type {Effect[]}
	*/
	#effects = [];
	/**
	* A source containing the number of pending async deriveds/expressions.
	* Only created if `$effect.pending()` is used inside the boundary,
	* otherwise updating the source results in needless `Batch.ensure()`
	* calls followed by no-op flushes. Created and cleared by `pending()` (outside the class, so
	* that `createSubscriber` is tree-shaken when `$effect.pending()` is unused)
	* @type {Source<number> | null}
	*/
	effect_pending = null;
	/**
	* Subscribes the current reaction to `effect_pending`. Created by `pending()` on first use
	* @type {(() => void) | null}
	*/
	effect_pending_subscriber = null;
	/**
	* @param {TemplateNode} node
	* @param {BoundaryProps} props
	* @param {((anchor: Node) => void)} children
	* @param {((error: unknown) => unknown) | undefined} [transform_error]
	*/
	constructor(node, props, children, transform_error) {
		this.#anchor = node;
		this.#props = props;
		this.#children = (anchor) => {
			var effect = active_effect;
			effect.b = this;
			effect.f |= 128;
			children(anchor);
		};
		this.parent = active_effect.b;
		this.transform_error = transform_error ?? this.parent?.transform_error ?? ((e) => e);
		this.#effect = block(() => {
			if (hydrating) {
				const comment_data = read_hydration_instruction(this.#hydrate_open);
				hydrate_next();
				if (comment_data.startsWith("[?")) {
					const serialized_error = JSON.parse(comment_data.slice(2));
					this.#hydrate_failed_content(serialized_error);
				} else this.#hydrate_resolved_content();
			} else this.#render();
		}, flags);
		if (hydrating) this.#anchor = hydrate_node;
	}
	#hydrate_resolved_content() {
		var was_hydrating = hydrating;
		try {
			this.#main_effect = branch(() => this.#children(this.#anchor));
		} catch (error) {
			if (was_hydrating) set_hydrating(true);
			this.error(error);
		}
	}
	/**
	* @param {unknown} error The deserialized error from the server's hydration comment
	*/
	#hydrate_failed_content(error) {
		const failed = this.#props.failed;
		const { reset, invoke_onerror } = this.#create_reset(error);
		queue_micro_task(invoke_onerror);
		if (!failed) return;
		this.#failed_effect = branch(() => {
			failed(this.#anchor, () => error, () => reset);
		});
	}
	/**
	* Creates the `reset` function for a failed boundary, along with a function
	* that invokes `onerror` with it (if provided)
	* @param {unknown} error
	* @returns {{ reset: () => void, invoke_onerror: () => void }}
	*/
	#create_reset(error) {
		var did_reset = false;
		var calling_on_error = false;
		const reset = () => {
			if (this.#is_destroyed()) return;
			if (did_reset) {
				svelte_boundary_reset_noop();
				return;
			}
			did_reset = true;
			if (calling_on_error) svelte_boundary_reset_onerror();
			if (this.#failed_effect !== null) pause_effect(this.#failed_effect, () => {
				this.#failed_effect = null;
			});
			this.#run(() => {
				this.#render();
			});
		};
		const invoke_onerror = () => {
			if (this.#is_destroyed()) return;
			try {
				calling_on_error = true;
				this.#props.onerror?.(error, reset);
				calling_on_error = false;
			} catch (err) {
				invoke_error_boundary(err, this.#effect && this.#effect.parent);
			}
		};
		return {
			reset,
			invoke_onerror
		};
	}
	#is_destroyed() {
		return (this.#effect.f & (DESTROYED | DESTROYING)) !== 0;
	}
	#hydrate_pending_content() {
		this.#props.pending;
	}
	#render() {
		try {
			this.local_pending_count = 0;
			this.#main_effect = branch(() => {
				this.#children(this.#anchor);
			});
			Batch.ensure();
		} catch (error) {
			this.error(error);
		}
	}
	/**
	* Defer an effect inside a pending boundary until the boundary resolves
	* @param {Effect} effect
	*/
	defer_effect(effect) {
		this.#effects.push(effect);
	}
	/**
	* @template T
	* @param {() => T} fn
	*/
	#run(fn) {
		var previous_effect = active_effect;
		var previous_reaction = active_reaction;
		var previous_ctx = component_context;
		set_active_effect(this.#effect);
		set_active_reaction(this.#effect);
		set_component_context(this.#effect.ctx);
		try {
			Batch.ensure();
			return fn();
		} finally {
			set_active_effect(previous_effect);
			set_active_reaction(previous_reaction);
			set_component_context(previous_ctx);
		}
	}
	/**
	* @param {Batch} batch
	*/
	is_ready(batch) {
		return batch.is_boundary_ready(this.#main_effect);
	}
	reveal() {
		this.is_pending = false;
		if (this.#pending_effect) pause_effect(this.#pending_effect, () => {
			this.#pending_effect = null;
		});
		if (this.#offscreen_fragment) try {
			insert_before(this.#anchor, this.#offscreen_fragment);
			this.#offscreen_fragment = null;
		} finally {}
	}
	/**
	* @param {Effect[]} queue
	*/
	queue_effects(queue) {
		for (const effect of this.#effects) {
			set_signal_status(effect, DIRTY);
			queue.push(effect);
		}
		this.#effects.length = 0;
	}
	/**
	* Update the source that powers `$effect.pending()` inside this boundary.
	* Do not call from inside the class
	* @param {1 | -1} d
	*/
	update_effect_pending(d) {}
	/** @param {unknown} error */
	error(error) {
		if (error === HYDRATION_ERROR) throw error;
		if (!boundaries_used || !this.#props.onerror && !this.#props.failed) throw error;
		this.#handle_error(error);
	}
	/**
	* @param {unknown} error
	*/
	#handle_error(error) {
		if (!boundaries_used) return;
		if (this.#main_effect) {
			destroy_effect(this.#main_effect);
			this.#main_effect = null;
		}
		if (this.#pending_effect) {
			destroy_effect(this.#pending_effect);
			this.#pending_effect = null;
		}
		if (this.#failed_effect) {
			destroy_effect(this.#failed_effect);
			this.#failed_effect = null;
		}
		if (hydrating) {
			set_hydrate_node(this.#hydrate_open);
			next();
			set_hydrate_node(skip_nodes());
		}
		let failed = this.#props.failed;
		/** @param {unknown} transformed_error */
		const handle_error_result = (transformed_error) => {
			if (this.#is_destroyed()) return;
			const { reset, invoke_onerror } = this.#create_reset(transformed_error);
			invoke_onerror();
			if (failed && !this.#is_destroyed()) this.#failed_effect = this.#run(() => {
				try {
					return branch(() => {
						var effect = active_effect;
						effect.b = this;
						effect.f |= 128;
						failed(this.#anchor, () => transformed_error, () => reset);
					});
				} catch (error) {
					invoke_error_boundary(error, this.#effect.parent);
					return null;
				}
			});
		};
		queue_micro_task(() => {
			if (this.#is_destroyed()) return;
			/** @type {unknown} */
			var result;
			try {
				result = this.transform_error(error);
			} catch (e) {
				invoke_error_boundary(e, this.#effect && this.#effect.parent);
				return;
			}
			if (result !== null && typeof result === "object" && typeof result.then === "function")
 /** @type {any} */ result.then(
				handle_error_result,
				/** @param {unknown} e */
				(e) => invoke_error_boundary(e, this.#effect && this.#effect.parent)
			);
			else handle_error_result(result);
		});
	}
};
/**
* @param {Element} text
* @param {string} value
* @returns {void}
*/
function set_text(text, value) {
	var str = value == null ? "" : typeof value === "object" ? `${value}` : value;
	if (str !== (text[TEXT_CACHE] ??= get_node_value(text))) {
		/** @type {any} */ text[TEXT_CACHE] = str;
		set_node_value(text, `${str}`);
	}
}
/**
* Mounts a component to the given target and returns the exports and potentially the props (if compiled with `accessors: true`) of the component.
* Transitions will play during the initial render unless the `intro` option is set to `false`.
*
* @template {Record<string, any>} Props
* @template {Record<string, any>} Exports
* @template [Renderer=undefined]
* @param {ComponentType<SvelteComponent<Props>> | Component<Props, Exports, any>} component
* @param {MountOptions<Props, Renderer>} options
* @returns {Exports}
*/
function mount(component, options) {
	return _mount(component, options);
}
/**
* Hydrates a component on the given target and returns the exports and potentially the props (if compiled with `accessors: true`) of the component
*
* @template {Record<string, any>} Props
* @template {Record<string, any>} Exports
* @template [Renderer=undefined]
* @param {ComponentType<SvelteComponent<Props>> | Component<Props, Exports, any>} component
* @param {{} extends Props ? {
* 		target: Document | Element | ShadowRoot;
* 		props?: Props;
* 		events?: Record<string, (e: any) => any>;
*  	context?: Map<any, any>;
* 		intro?: boolean;
* 		recover?: boolean;
*		transformError?: (error: unknown) => unknown;
* 	} : {
* 		target: Document | Element | ShadowRoot;
* 		props: Props;
* 		events?: Record<string, (e: any) => any>;
*  	context?: Map<any, any>;
* 		intro?: boolean;
* 		recover?: boolean;
*		transformError?: (error: unknown) => unknown;
* 	}} options
* @returns {Exports}
*/
function hydrate(component, options) {
	options.intro = options.intro ?? false;
	const target = options.target;
	const was_hydrating = hydrating;
	const previous_hydrate_node = hydrate_node;
	try {
		var anchor = /* @__PURE__ */ get_first_child(target);
		while (anchor && (node_type(anchor) !== 8 || get_node_value(anchor) !== "[")) anchor = /* @__PURE__ */ get_next_sibling(anchor);
		if (!anchor) throw HYDRATION_ERROR;
		set_hydrating(true);
		set_hydrate_node(anchor);
		const instance = _mount(component, {
			...options,
			anchor
		});
		set_hydrating(false);
		return instance;
	} catch (error) {
		if (error instanceof Error && error.message.split("\n").some((line) => line.startsWith("https://svelte.dev/e/"))) throw error;
		if (error !== HYDRATION_ERROR) console.warn("Failed to hydrate: ", error);
		if (options.recover === false) hydration_failed();
		clear_text_content(target);
		set_hydrating(false);
		return mount(component, options);
	} finally {
		set_hydrating(was_hydrating);
		set_hydrate_node(previous_hydrate_node);
	}
}
/**
* @template {Record<string, any>} Exports
* @param {ComponentType<SvelteComponent<any>> | Component<any>} Component
* @param {MountOptions<any, any> & { renderer?: Renderer }} options
* @returns {Exports}
*/
function _mount(Component, options) {
	return _mount_inner(Component, options);
}
/**
* @template {Record<string, any>} Exports
* @param {ComponentType<SvelteComponent<any>> | Component<any>} Component
* @param {MountOptions<any, any> & { renderer?: Renderer }} options
* @returns {Exports}
*/
function _mount_inner(Component, { target, anchor, props = {}, events, context, intro = true, transformError, renderer }) {
	/** @type {Exports} */
	var component = void 0;
	var unmount = component_root(() => {
		var anchor_node = anchor ?? append_child(target, create_anchor());
		new Boundary(anchor_node, { pending: () => {} }, (anchor_node) => {
			push({});
			var ctx = component_context;
			if (context) ctx.c = context;
			if (events)
 /** @type {any} */ props.$$events = events;
			if (hydrating) assign_nodes(anchor_node, null);
			component = Component(anchor_node, props) || mark_as_component();
			if (hydrating) {
				/** @type {Effect & { nodes: EffectNodes }} */ active_effect.nodes.end = hydrate_node;
				if (hydrate_node === null || node_type(hydrate_node) !== 8 || get_node_value(hydrate_node) !== "]") {
					hydration_mismatch();
					throw HYDRATION_ERROR;
				}
			}
			pop();
		}, transformError);
		var stop_listening = renderer ? null : listen_to_delegated_events(target);
		return () => {
			stop_listening?.();
			if (anchor_node !== anchor) {
				var parent = get_parent_node(anchor_node);
				if (parent) remove_child(parent, anchor_node);
			}
		};
	});
	mounted_components.set(component, unmount);
	return component;
}
/**
* References of the components that were mounted or hydrated.
* Uses a `WeakMap` to avoid memory leaks.
*/
var mounted_components = /* @__PURE__ */ new WeakMap();
/**
* Unmounts a component that was previously mounted using `mount` or `hydrate`.
*
* Since 5.13.0, if `options.outro` is `true`, [transitions](https://svelte.dev/docs/svelte/transition) will play before the component is removed from the DOM.
*
* Returns a `Promise` that resolves after transitions have completed if `options.outro` is true, or immediately otherwise (prior to 5.13.0, returns `void`).
*
* ```js
* import { mount, unmount } from 'svelte';
* import App from './App.svelte';
*
* const app = mount(App, { target: document.body });
*
* // later...
* unmount(app, { outro: true });
* ```
* @param {Record<string, any>} component
* @param {{ outro?: boolean }} [options]
* @returns {Promise<void>}
*/
function unmount(component, options) {
	const fn = mounted_components.get(component);
	if (fn) {
		mounted_components.delete(component);
		return fn(options);
	}
	return Promise.resolve();
}
// ../../node_modules/svelte/src/internal/client/dom/blocks/branches.js
/** @import { Effect, TemplateNode } from '#client' */
/** @import { Renderer } from '../../custom-renderer/types.js' */
/** @import { Batch } from '../../reactivity/batch.js' */
/**
* @typedef {{ effect: Effect, fragment: DocumentFragment }} Branch
*/
/**
* @template Key
*/
var BranchManager = class {
	/** @type {TemplateNode} */
	anchor;
	/** @type {Map<Batch, Key>} */
	#batches = /* @__PURE__ */ new Map();
	/**
	* Map of keys to effects that are currently rendered in the DOM.
	* These effects are visible and actively part of the document tree.
	* Example:
	* ```
	* {#if condition}
	* 	foo
	* {:else}
	* 	bar
	* {/if}
	* ```
	* Can result in the entries `true->Effect` and `false->Effect`
	* @type {Map<Key, Effect>}
	*/
	#onscreen = /* @__PURE__ */ new Map();
	/**
	* Similar to #onscreen with respect to the keys, but contains branches that are not yet
	* in the DOM, because their insertion is deferred.
	* @type {Map<Key, Branch>}
	*/
	#offscreen = /* @__PURE__ */ new Map();
	/**
	* Keys of effects that are currently outroing
	* @type {Set<Key>}
	*/
	#outroing = /* @__PURE__ */ new Set();
	/**
	* Whether to pause (i.e. outro) on change, or destroy immediately.
	* This is necessary for `<svelte:element>`
	*/
	#transition = true;
	/**
	* The renderer that was active when this BranchManager was created.
	* Needed so that #commit can push the correct renderer when doing DOM operations
	* outside of an effect context (e.g. as a batch commit callback).
	* @type {Renderer | null}
	*/
	#renderer = null;
	/**
	* @param {TemplateNode} anchor
	* @param {boolean} transition
	*/
	constructor(anchor, transition = true) {
		this.anchor = anchor;
		this.#transition = transition;
		this.#renderer = current_renderer;
	}
	/**
	* @param {Batch} batch
	*/
	#commit = (batch) => {
		if (!this.#batches.has(batch)) return;
		try {
			var key = this.#batches.get(batch);
			var onscreen = this.#onscreen.get(key);
			if (onscreen) {
				resume_effect(onscreen);
				this.#outroing.delete(key);
			} else {
				var offscreen = this.#offscreen.get(key);
				if (offscreen) {
					resume_effect(offscreen.effect);
					this.#onscreen.set(key, offscreen.effect);
					this.#offscreen.delete(key);
					remove_node(get_last_child(offscreen.fragment));
					insert_before(this.anchor, offscreen.fragment);
					onscreen = offscreen.effect;
					onscreen.f &= ~EFFECT_OFFSCREEN;
				}
			}
			this.#discard(batch);
			for (const [k, effect] of this.#onscreen) {
				if (k === key || this.#outroing.has(k)) continue;
				const on_destroy = () => {
					if (Array.from(this.#batches.values()).includes(k)) {
						var fragment = create_fragment();
						move_effect(effect, fragment);
						append_child(fragment, create_anchor());
						this.#offscreen.set(k, {
							effect,
							fragment
						});
					} else destroy_effect(effect);
					this.#outroing.delete(k);
					this.#onscreen.delete(k);
				};
				if (this.#transition || !onscreen) {
					this.#outroing.add(k);
					pause_effect(effect, on_destroy, false);
				} else on_destroy();
			}
		} finally {}
	};
	/**
	* @param {Batch} batch
	*/
	#discard = (batch) => {
		for (const b of this.#batches.keys()) if (b === batch || !b.linked) this.#batches.delete(b);
		const keys = Array.from(this.#batches.values());
		for (const [k, branch] of this.#offscreen) if (!keys.includes(k)) {
			destroy_effect(branch.effect);
			this.#offscreen.delete(k);
		}
	};
	/**
	*
	* @param {any} key
	* @param {null | ((target: TemplateNode) => void)} fn
	*/
	ensure(key, fn) {
		var batch = current_batch;
		var defer = should_defer_append();
		if (fn && !this.#onscreen.has(key) && !this.#offscreen.has(key)) {
			if (defer) {
				var fragment = create_fragment();
				var target = create_anchor();
				append_child(fragment, target);
				var effect = branch(() => fn(target));
				effect.f |= EFFECT_OFFSCREEN;
				batch.unskip_new_effect(effect);
				this.#offscreen.set(key, {
					effect,
					fragment
				});
			} else this.#onscreen.set(key, branch(() => fn(this.anchor)));
		}
		this.#batches.set(batch, key);
		if (defer) {
			for (const [k, effect] of this.#onscreen) if (k === key) batch.unskip_effect(effect);
			else batch.skip_effect(effect);
			for (const [k, branch] of this.#offscreen) if (k === key) batch.unskip_effect(branch.effect);
			else batch.skip_effect(branch.effect);
			batch.oncommit(this.#commit);
			batch.ondiscard(this.#discard);
		} else {
			if (hydrating) this.anchor = hydrate_node;
			this.#commit(batch);
			if (batch !== null && batch.has_skipped_branches) {
				var selected = this.#onscreen.get(key);
				if (selected !== void 0) batch.unskip_effect(selected);
			}
		}
	}
};
// ../../node_modules/svelte/src/internal/client/dom/blocks/snippet.js
/** @import { Renderer } from '../../custom-renderer/types.js' */
/** @import { Snippet } from 'svelte' */
/** @import { TemplateNode } from '#client' */
/** @import { Getters } from '#shared' */
/**
* @template {(node: TemplateNode, ...args: any[]) => void} SnippetFn
* @param {TemplateNode} node
* @param {() => SnippetFn | null | undefined} get_snippet
* @param {(() => any)[]} args
* @returns {void}
*/
function snippet(node, get_snippet, ...args) {
	var branches = new BranchManager(node);
	block(() => {
		const snippet = get_snippet() ?? null;
		branches.ensure(snippet, snippet && ((anchor) => snippet(anchor, ...args)));
	}, EFFECT_TRANSPARENT);
}
// ../../node_modules/svelte/src/index-client.js
/** @import { ComponentContext, ComponentContextLegacy } from '#client' */
/** @import { EventDispatcher } from './index.js' */
/** @import { NotFunction } from './internal/types.js' */
/**
* `onMount`, like [`$effect`](https://svelte.dev/docs/svelte/$effect), schedules a function to run as soon as the component has been mounted to the DOM.
* Unlike `$effect`, the provided function only runs once.
*
* It must be called during the component's initialisation (but doesn't need to live _inside_ the component;
* it can be called from an external module). If a function is returned _synchronously_ from `onMount`,
* it will be called when the component is unmounted.
*
* `onMount` functions do not run during [server-side rendering](https://svelte.dev/docs/svelte/svelte-server#render).
*
* @template T
* @param {() => NotFunction<T> | Promise<NotFunction<T>> | (() => any)} fn
* @returns {void}
*/
function onMount(fn) {
	if (component_context === null) lifecycle_outside_component("onMount");
	user_effect(() => {
		const cleanup = untrack(fn);
		if (typeof cleanup === "function") return cleanup;
	});
}
// ../../node_modules/svelte/src/internal/client/dom/blocks/if.js
/** @import { TemplateNode } from '#client' */
/**
* @param {TemplateNode} node
* @param {(branch: (fn: (anchor: Node) => void, key?: number | false) => void) => void} fn
* @param {boolean} [elseif] True if this is an `{:else if ...}` block rather than an `{#if ...}`, as that affects which transitions are considered 'local'
* @returns {void}
*/
function if_block(node, fn, elseif = false) {
	/** @type {TemplateNode | undefined} */
	var marker;
	if (hydrating) {
		marker = hydrate_node;
		hydrate_next();
	}
	var branches = new BranchManager(node);
	var flags = elseif ? EFFECT_TRANSPARENT : 0;
	/**
	* @param {number | false} key
	* @param {null | ((anchor: Node) => void)} fn
	*/
	function update_branch(key, fn) {
		if (hydrating) {
			var data = read_hydration_instruction(marker);
			if (key !== parseInt(data.substring(1))) {
				var anchor = skip_nodes();
				set_hydrate_node(anchor);
				branches.anchor = anchor;
				set_hydrating(false);
				branches.ensure(key, fn);
				set_hydrating(true);
				return;
			}
		}
		branches.ensure(key, fn);
	}
	block(() => {
		var has_branch = false;
		fn((fn, key = 0) => {
			has_branch = true;
			update_branch(key, fn);
		});
		if (!has_branch) update_branch(-1, null);
	}, flags);
}
// ../../node_modules/svelte/src/internal/client/dom/blocks/key.js
/** @import { TemplateNode } from '#client' */
var NAN = Symbol("NaN");
/**
* @template V
* @param {TemplateNode} node
* @param {() => V} get_key
* @param {(anchor: Node) => TemplateNode | void} render_fn
* @returns {void}
*/
function key(node, get_key, render_fn) {
	if (hydrating) hydrate_next();
	var branches = new BranchManager(node);
	var legacy = !is_runes();
	block(() => {
		var key = get_key();
		if (key !== key) key = NAN;
		if (legacy && key !== null && typeof key === "object") key = {};
		branches.ensure(key, render_fn);
	});
}
// ../../node_modules/clsx/dist/clsx.mjs
function r(e) {
	var t, f, n = "";
	if ("string" == typeof e || "number" == typeof e) n += e;
	else if ("object" == typeof e) if (Array.isArray(e)) {
		var o = e.length;
		for (t = 0; t < o; t++) e[t] && (f = r(e[t])) && (n && (n += " "), n += f);
	} else for (f in e) e[f] && (n && (n += " "), n += f);
	return n;
}
function clsx$1() {
	for (var e, t, f = 0, n = "", o = arguments.length; f < o; f++) (e = arguments[f]) && (t = r(e)) && (n && (n += " "), n += t);
	return n;
}
// ../../node_modules/svelte/src/internal/shared/attributes.js
/**
* Small wrapper around clsx to preserve Svelte's (weird) handling of falsy values.
* TODO Svelte 6 revisit this, and likely turn all falsy values into the empty string (what clsx also does)
* @param  {any} value
*/
function clsx(value) {
	if (typeof value === "object") return clsx$1(value);
	else return value ?? "";
}
var whitespace = [..." 	\n\r\f\xA0\v﻿"];
/**
* @param {any} value
* @param {string | null} [hash]
* @param {Record<string, boolean>} [directives]
* @returns {string | null}
*/
function to_class(value, hash, directives) {
	var classname = value == null ? "" : "" + value;
	if (hash) classname = classname ? classname + " " + hash : hash;
	if (directives) {
		for (var key of Object.keys(directives)) if (directives[key]) classname = classname ? classname + " " + key : key;
		else if (classname.length) {
			var len = key.length;
			var a = 0;
			while ((a = classname.indexOf(key, a)) >= 0) {
				var b = a + len;
				if ((a === 0 || whitespace.includes(classname[a - 1])) && (b === classname.length || whitespace.includes(classname[b]))) classname = (a === 0 ? "" : classname.substring(0, a)) + classname.substring(b + 1);
				else a = b;
			}
		}
	}
	return classname === "" ? null : classname;
}
/**
*
* @param {Record<string,any>} styles
* @param {boolean} important
*/
function append_styles(styles, important = false) {
	var separator = important ? " !important;" : ";";
	var css = "";
	for (var key of Object.keys(styles)) {
		var value = styles[key];
		if (value != null && value !== "") css += " " + key + ": " + value + separator;
	}
	return css;
}
/**
* @param {string} name
* @returns {string}
*/
function to_css_name(name) {
	if (name[0] !== "-" || name[1] !== "-") return name.toLowerCase();
	return name;
}
/**
* @param {any} value
* @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [styles]
* @returns {string | null}
*/
function to_style(value, styles) {
	if (styles) {
		var new_style = "";
		/** @type {Record<string,any> | undefined} */
		var normal_styles;
		/** @type {Record<string,any> | undefined} */
		var important_styles;
		if (Array.isArray(styles)) {
			normal_styles = styles[0];
			important_styles = styles[1];
		} else normal_styles = styles;
		if (value) {
			value = String(value).replaceAll(/\/\*.*?\*\//g, "").trim();
			/** @type {boolean | '"' | "'"} */
			var in_str = false;
			var in_apo = 0;
			var in_comment = false;
			var reserved_names = [];
			if (normal_styles) reserved_names.push(...Object.keys(normal_styles).map(to_css_name));
			if (important_styles) reserved_names.push(...Object.keys(important_styles).map(to_css_name));
			var start_index = 0;
			var name_index = -1;
			const len = value.length;
			for (var i = 0; i < len; i++) {
				var c = value[i];
				if (in_comment) {
					if (c === "/" && value[i - 1] === "*") in_comment = false;
				} else if (in_str) {
					if (in_str === c) in_str = false;
				} else if (c === "/" && value[i + 1] === "*") in_comment = true;
				else if (c === "\"" || c === "'") in_str = c;
				else if (c === "(") in_apo++;
				else if (c === ")") in_apo--;
				if (!in_comment && in_str === false && in_apo === 0) {
					if (c === ":" && name_index === -1) name_index = i;
					else if (c === ";" || i === len - 1) {
						if (name_index !== -1) {
							var name = to_css_name(value.substring(start_index, name_index).trim());
							if (!reserved_names.includes(name)) {
								if (c !== ";") i++;
								var property = value.substring(start_index, i).trim();
								new_style += " " + property + ";";
							}
						}
						start_index = i + 1;
						name_index = -1;
					}
				}
			}
		}
		if (normal_styles) new_style += append_styles(normal_styles);
		if (important_styles) new_style += append_styles(important_styles, true);
		new_style = new_style.trim();
		return new_style === "" ? null : new_style;
	}
	return value == null ? null : String(value);
}
// ../../node_modules/svelte/src/internal/client/dom/blocks/each.js
/** @import { EachItem, EachOutroGroup, EachState, Effect, EffectNodes, MaybeSource, TemplateNode } from '#client' */
/** @import { Batch } from '../../reactivity/batch.js'; */
/**
* @param {any} _
* @param {number} i
*/
function index(_, i) {
	return i;
}
/**
* Pause multiple effects simultaneously, and coordinate their
* subsequent destruction. Used in each blocks
* @param {EachState} state
* @param {Effect[]} to_destroy
* @param {null | Node} controlled_anchor
*/
function pause_effects(state, to_destroy, controlled_anchor) {
	/** @type {Effect[]} */
	var done = [];
	var length = to_destroy.length;
	/** @type {EachOutroGroup} */
	var group;
	for (var i = 0; i < length; i++) {
		let effect = to_destroy[i];
		pause_effect(effect, () => {
			if (group) {
				group.pending.delete(effect);
				group.done.add(effect);
				if (group.pending.size === 0) {
					var groups = state.outrogroups;
					destroy_effects(state, array_from(group.done));
					groups.delete(group);
					if (groups.size === 0) state.outrogroups = null;
				}
			} else done.push(effect);
		}, false);
	}
	if (done.length === length) {
		var fast_path = controlled_anchor !== null && state.pending.size === 0;
		if (fast_path) {
			var anchor = controlled_anchor;
			var parent_node = get_parent_node(anchor);
			clear_text_content(parent_node);
			append_child(parent_node, anchor);
			state.items.clear();
		}
		destroy_effects(state, to_destroy, !fast_path);
	} else {
		group = {
			pending: new Set(to_destroy),
			done: new Set(done)
		};
		for (const effect of done) group.pending.delete(effect);
		(state.outrogroups ??= /* @__PURE__ */ new Set()).add(group);
	}
}
/**
* @param {EachState} state
* @returns {Set<Effect>}
*/
function selected_effects(state) {
	var selected = /* @__PURE__ */ new Set();
	for (const keys of state.pending.values()) for (const key of keys) selected.add(
		/** @type {EachItem} */
		state.items.get(key).e
	);
	return selected;
}
/**
* @param {EachState} state
* @param {Effect[]} to_destroy
* @param {boolean} remove_dom
*/
function destroy_effects(state, to_destroy, remove_dom = true) {
	var preserved_effects = state.pending.size > 0 ? selected_effects(state) : void 0;
	for (var i = 0; i < to_destroy.length; i++) {
		var e = to_destroy[i];
		if (preserved_effects?.has(e)) {
			e.f |= EFFECT_OFFSCREEN;
			move_effect(e, create_fragment());
			if (e !== state.effect.last) {
				link(state, e.prev, e.next);
				link(state, state.effect.last, e);
				link(state, e, null);
			}
		} else destroy_effect(to_destroy[i], remove_dom);
	}
}
/**
* Whether the item is outroing, i.e. `pause_effects` destroys it (or keeps it offscreen) once its outro is done
* @param {EachState} state
* @param {Effect} effect
*/
function is_outroing(state, effect) {
	if (state.outrogroups !== null) {
		for (const group of state.outrogroups) if (group.pending.has(effect) || group.done.has(effect)) return true;
	}
	return false;
}
/** @type {WeakMap<WeakKey, TemplateNode>} */
var offscreen_anchors = /* @__PURE__ */ new WeakMap();
var dom_weak_key = {};
/**
* Returns an anchor node suitable for offscreen rendering.
* When a custom renderer is active, the anchor must have a parent
* (so that `getParent()` works), so we place the text node inside
* a fragment. The result is cached just like the non-renderer path.
* @returns {TemplateNode}
*/
function get_offscreen_anchor() {
	var cached = offscreen_anchors.get(current_renderer ?? dom_weak_key);
	if (cached) return cached;
	var offscreen_anchor = create_anchor();
	if (current_renderer) append_child(create_fragment(), offscreen_anchor);
	offscreen_anchors.set(current_renderer ?? dom_weak_key, offscreen_anchor);
	return offscreen_anchor;
}
/**
* @template V
* @param {Element | Comment} node The next sibling node, or the parent node if this is a 'controlled' block
* @param {number} flags
* @param {() => V[]} get_collection
* @param {(value: V, index: number) => any} get_key
* @param {(anchor: Node, item: MaybeSource<V>, index: MaybeSource<number>) => void} render_fn
* @param {null | ((anchor: Node) => void)} fallback_fn
* @returns {void}
*/
function each(node, flags, get_collection, get_key, render_fn, fallback_fn = null) {
	var anchor = node;
	/** @type {Map<any, EachItem>} */
	var items = /* @__PURE__ */ new Map();
	if ((flags & 4) !== 0) {
		var parent_node = node;
		anchor = hydrating ? set_hydrate_node(/* @__PURE__ */ get_first_child(parent_node)) : append_child(parent_node, create_anchor());
	}
	if (hydrating) hydrate_next();
	/** @type {Effect | null} */
	var fallback = null;
	var each_array = /* @__PURE__ */ derived_safe_equal(() => {
		var collection = get_collection();
		return is_array(collection) ? collection : collection == null ? [] : array_from(collection);
	});
	/** @type {Map<Batch, Set<any>>} */
	var pending = /* @__PURE__ */ new Map();
	var first_run = true;
	/**
	* @param {Batch} batch
	*/
	function commit(batch) {
		if ((state.effect.f & 16384) !== 0) return;
		try {
			state.pending.delete(batch);
			var array = get(each_array);
			state.fallback = fallback;
			reconcile(state, array, anchor, flags, get_key);
			if (fallback !== null) {
				if (array.length === 0) {
					if ((fallback.f & 33554432) === 0) resume_effect(fallback);
					else {
						fallback.f ^= EFFECT_OFFSCREEN;
						move(fallback, null, anchor);
					}
				} else pause_effect(fallback, () => {
					fallback = null;
				});
			}
		} finally {}
		destroy_unselected();
	}
	/**
	* @param {Batch} batch
	*/
	function discard(batch) {
		state.pending.delete(batch);
		if ((state.effect.f & 16384) === 0) destroy_unselected();
	}
	/**
	* Destroys the offscreen items that no pending batch selects anymore. Offscreen items only exist
	* for the batches that select them: they were created in their view, or kept for them when a
	* commit removed them (see `destroy_effects`). A batch stops selecting an item when it's discarded,
	* or when its block runs again without it. `reconcile` doesn't destroy such an item if it was kept,
	* as kept items are paused, and it leaves paused items alone (taking them to be outroing)
	*/
	function destroy_unselected() {
		/** @type {Set<Effect> | undefined} */
		var selected;
		var effect = state.effect.last;
		while (effect !== null) {
			var prev = effect.prev;
			if ((effect.f & 32) !== 0 && effect !== fallback) {
				if ((effect.f & 33554432) === 0) break;
				selected ??= selected_effects(state);
				if (!selected.has(effect) && !is_outroing(state, effect)) destroy_effect(effect);
			}
			effect = prev;
		}
	}
	/** @type {EachState} */
	var state = {
		effect: block(() => {
			var array = get(each_array);
			var length = array.length;
			/** `true` if there was a hydration mismatch. Needs to be a `let` or else it isn't treeshaken out */
			let mismatch = false;
			if (hydrating) {
				if (read_hydration_instruction(anchor) === "[!" !== (length === 0)) {
					anchor = skip_nodes();
					set_hydrate_node(anchor);
					set_hydrating(false);
					mismatch = true;
				}
			}
			var keys = /* @__PURE__ */ new Set();
			var batch = current_batch;
			var defer = should_defer_append();
			for (var index = 0; index < length; index += 1) {
				if (hydrating && node_type(hydrate_node) === 8 && get_node_value(hydrate_node) === "]") {
					anchor = hydrate_node;
					mismatch = true;
					set_hydrating(false);
				}
				var value = array[index];
				var key = get_key(value, index);
				var item = first_run ? null : items.get(key);
				if (item) {
					if (item.v) internal_set(item.v, value);
					if (item.i) internal_set(item.i, index);
					if (defer) batch.unskip_effect(item.e);
				} else {
					item = create_item(items, first_run ? anchor : get_offscreen_anchor(), value, key, index, render_fn, flags, get_collection);
					if (!first_run) {
						item.e.f |= EFFECT_OFFSCREEN;
						if (defer) batch.unskip_new_effect(item.e);
					}
					items.set(key, item);
				}
				keys.add(key);
			}
			if (length === 0 && fallback_fn && !fallback) {
				if (first_run) fallback = branch(() => fallback_fn(anchor));
				else {
					fallback = branch(() => fallback_fn(get_offscreen_anchor()));
					fallback.f |= EFFECT_OFFSCREEN;
					if (defer) batch.unskip_new_effect(fallback);
				}
			}
			if (defer && fallback !== null) {
				if (length === 0) batch.unskip_effect(fallback);
				else batch.skip_effect(fallback);
			}
			if (length > keys.size) each_key_duplicate("", "", "");
			if (hydrating && length > 0) set_hydrate_node(skip_nodes());
			if (!first_run) {
				pending.set(batch, keys);
				if (defer) {
					for (const [key, item] of items) if (!keys.has(key)) batch.skip_effect(item.e);
					batch.oncommit(commit);
					batch.ondiscard(discard);
				} else {
					commit(batch);
					if (batch !== null && batch.has_skipped_branches) {
						for (const key of keys) {
							var selected = items.get(key);
							if (selected !== void 0) batch.unskip_effect(selected.e);
						}
						if (length === 0 && fallback !== null) batch.unskip_effect(fallback);
					}
				}
			}
			if (mismatch) set_hydrating(true);
			get(each_array);
		}),
		flags,
		items,
		pending,
		outrogroups: null,
		fallback
	};
	first_run = false;
	if (hydrating) anchor = hydrate_node;
}
/**
* Skip past any non-branch effects (which could be created with `createSubscriber`, for example) to find the next branch effect
* @param {Effect | null} effect
* @returns {Effect | null}
*/
function skip_to_branch(effect) {
	while (effect !== null && (effect.f & 32) === 0) effect = effect.next;
	return effect;
}
/**
* Add, remove, or reorder items output by an each block as its input changes
* @template V
* @param {EachState} state
* @param {Array<V>} array
* @param {Element | Comment | Text} anchor
* @param {number} flags
* @param {(value: V, index: number) => any} get_key
* @returns {void}
*/
function reconcile(state, array, anchor, flags, get_key) {
	var is_animated = (flags & 8) !== 0;
	var length = array.length;
	var items = state.items;
	var current = skip_to_branch(state.effect.first);
	/** @type {undefined | Set<Effect>} */
	var seen;
	/** @type {Effect | null} */
	var prev = null;
	/** @type {undefined | Set<Effect>} */
	var to_animate;
	/** @type {Effect[]} */
	var matched = [];
	/** @type {Effect[]} */
	var stashed = [];
	/** @type {V} */
	var value;
	/** @type {any} */
	var key;
	/** @type {Effect | undefined} */
	var effect;
	/** @type {number} */
	var i;
	if (is_animated) for (i = 0; i < length; i += 1) {
		value = array[i];
		key = get_key(value, i);
		effect = items.get(key).e;
		if ((effect.f & 33554432) === 0) {
			effect.nodes?.a?.measure();
			(to_animate ??= /* @__PURE__ */ new Set()).add(effect);
		}
	}
	for (i = 0; i < length; i += 1) {
		value = array[i];
		key = get_key(value, i);
		effect = items.get(key).e;
		if (state.outrogroups !== null) for (const group of state.outrogroups) {
			group.pending.delete(effect);
			group.done.delete(effect);
		}
		if ((effect.f & 8192) !== 0) {
			resume_effect(effect);
			if (is_animated) {
				effect.nodes?.a?.unfix();
				(to_animate ??= /* @__PURE__ */ new Set()).delete(effect);
			}
		}
		if ((effect.f & 33554432) !== 0) {
			effect.f ^= EFFECT_OFFSCREEN;
			if (effect === current) move(effect, null, anchor);
			else {
				var next = prev ? prev.next : current;
				if (effect === state.effect.last) state.effect.last = effect.prev;
				if (effect.prev) effect.prev.next = effect.next;
				if (effect.next) effect.next.prev = effect.prev;
				link(state, prev, effect);
				link(state, effect, next);
				move(effect, next, anchor);
				prev = effect;
				matched = [];
				stashed = [];
				current = skip_to_branch(prev.next);
				continue;
			}
		}
		if (effect !== current) {
			if (seen !== void 0 && seen.has(effect)) {
				if (matched.length < stashed.length) {
					var start = stashed[0];
					var j;
					prev = start.prev;
					var a = matched[0];
					var b = matched[matched.length - 1];
					for (j = 0; j < matched.length; j += 1) move(matched[j], start, anchor);
					for (j = 0; j < stashed.length; j += 1) seen.delete(stashed[j]);
					link(state, a.prev, b.next);
					link(state, prev, a);
					link(state, b, start);
					current = start;
					prev = b;
					i -= 1;
					matched = [];
					stashed = [];
				} else {
					seen.delete(effect);
					move(effect, current, anchor);
					link(state, effect.prev, effect.next);
					link(state, effect, prev === null ? state.effect.first : prev.next);
					link(state, prev, effect);
					prev = effect;
				}
				continue;
			}
			matched = [];
			stashed = [];
			while (current !== null && current !== effect) {
				(seen ??= /* @__PURE__ */ new Set()).add(current);
				stashed.push(current);
				current = skip_to_branch(current.next);
			}
			if (current === null) continue;
		}
		if ((effect.f & 33554432) === 0) matched.push(effect);
		prev = effect;
		current = skip_to_branch(effect.next);
	}
	if (state.outrogroups !== null) {
		for (const group of state.outrogroups) if (group.pending.size === 0) {
			destroy_effects(state, array_from(group.done));
			state.outrogroups?.delete(group);
		}
		if (state.outrogroups.size === 0) state.outrogroups = null;
	}
	if (current !== null || seen !== void 0) {
		/** @type {Effect[]} */
		var to_destroy = [];
		if (seen !== void 0) {
			for (effect of seen) if ((effect.f & 8192) === 0) to_destroy.push(effect);
		}
		while (current !== null) {
			if ((current.f & 8192) === 0 && current !== state.fallback) to_destroy.push(current);
			current = skip_to_branch(current.next);
		}
		var destroy_length = to_destroy.length;
		if (destroy_length > 0) {
			var controlled_anchor = (flags & 4) !== 0 && length === 0 ? anchor : null;
			if (is_animated) {
				for (i = 0; i < destroy_length; i += 1) {
					var am = to_destroy[i].nodes?.a;
					am?.measure();
					am?.capture_size();
				}
				for (i = 0; i < destroy_length; i += 1) to_destroy[i].nodes?.a?.set_position();
				for (i = 0; i < destroy_length; i += 1) to_destroy[i].nodes?.a?.set_transform();
			}
			pause_effects(state, to_destroy, controlled_anchor);
		}
	}
	if (is_animated) queue_micro_task(() => {
		if (to_animate === void 0) return;
		for (effect of to_animate) effect.nodes?.a?.apply();
	});
}
/**
* @template V
* @param {Map<any, EachItem>} items
* @param {Node} anchor
* @param {V} value
* @param {unknown} key
* @param {number} index
* @param {(anchor: Node, item: MaybeSource<V>, index: MaybeSource<number>, collection: () => V[]) => void} render_fn
* @param {number} flags
* @param {() => V[]} get_collection
* @returns {EachItem}
*/
function create_item(items, anchor, value, key, index, render_fn, flags, get_collection) {
	var v = (flags & 1) !== 0 ? (flags & 16) === 0 ? /* @__PURE__ */ mutable_source(value, false, false) : source(value) : null;
	var i = (flags & 2) !== 0 ? source(index) : null;
	return {
		v,
		i,
		e: branch(() => {
			render_fn(anchor, v ?? value, i ?? index, get_collection);
			return () => {
				items.delete(key);
			};
		})
	};
}
/**
* @param {Effect} effect
* @param {Effect | null} next
* @param {Text | Element | Comment} anchor
*/
function move(effect, next, anchor) {
	if (!effect.nodes) return;
	var node = effect.nodes.start;
	var end = effect.nodes.end;
	var dest = next && (next.f & 33554432) === 0 ? next.nodes.start : anchor;
	while (node !== null) {
		var next_node = /* @__PURE__ */ get_next_sibling(node);
		insert_before(dest, node);
		if (node === end) return;
		node = next_node;
	}
}
/**
* @param {EachState} state
* @param {Effect | null} prev
* @param {Effect | null} next
*/
function link(state, prev, next) {
	if (prev === null) state.effect.first = next;
	else prev.next = next;
	if (next === null) state.effect.last = prev;
	else next.prev = prev;
}
// ../../node_modules/svelte/src/internal/client/dom/blocks/svelte-element.js
/** @import { Effect, EffectNodes, TemplateNode } from '#client' */
/**
* @param {Comment | Element} node
* @param {() => string} get_tag
* @param {boolean} is_svg
* @param {undefined | ((element: Element, anchor: Node | null) => void)} render_fn,
* @param {undefined | (() => string)} get_namespace
* @param {undefined | [number, number]} location
* @returns {void}
*/
function element(node, get_tag, is_svg, render_fn, get_namespace, location) {
	let was_hydrating = hydrating;
	if (hydrating) hydrate_next();
	/** @type {null | Element} */
	var element = null;
	if (hydrating && node_type(hydrate_node) === 1) {
		element = hydrate_node;
		hydrate_next();
	}
	var anchor = hydrating ? hydrate_node : node;
	var branches = new BranchManager(anchor, false);
	block(() => {
		const next_tag = get_tag() || null;
		var ns = get_namespace ? get_namespace() : is_svg || next_tag === "svg" ? NAMESPACE_SVG : void 0;
		if (next_tag === null) {
			branches.ensure(null, null);
			return;
		}
		branches.ensure(next_tag, (anchor) => {
			if (next_tag) {
				var is_hydrating = hydrating;
				element = hydrating ? element : create_element(next_tag, ns);
				assign_nodes(element, element);
				if (render_fn) {
					var tmp_comment = null;
					if (hydrating && is_raw_text_element(next_tag)) append_child(element, tmp_comment = create_comment(""));
					var child_anchor = hydrating ? /* @__PURE__ */ get_first_child(element) : append_child(element, create_anchor());
					if (hydrating) {
						if (child_anchor === null) set_hydrating(false);
						else set_hydrate_node(child_anchor);
					}
					render_fn(element, child_anchor);
					if (tmp_comment) remove_child(element, tmp_comment);
				}
				/** @type {Effect & { nodes: EffectNodes }} */ active_effect.nodes.end = element;
				if (!is_hydrating) insert_before(anchor, element);
			}
			if (hydrating) set_hydrate_node(anchor);
		});
		return () => {
			if (next_tag);
		};
	}, EFFECT_TRANSPARENT);
	teardown(() => {});
	if (was_hydrating) {
		set_hydrating(true);
		set_hydrate_node(anchor);
	}
}
// ../../node_modules/svelte/src/internal/client/dom/elements/attachments.js
/** @import { Effect } from '#client' */
/**
* @param {Element} node
* @param {() => (node: Element) => void} get_fn
*/
function attach(node, get_fn) {
	/** @type {false | undefined | ((node: Element) => void)} */
	var fn = void 0;
	/** @type {Effect | null} */
	var e;
	managed(() => {
		if (fn !== (fn = get_fn())) {
			if (e) {
				destroy_effect(e);
				e = null;
			}
			if (fn) e = branch(() => {
				effect(() => fn(node));
			});
		}
	});
}
// ../../node_modules/svelte/src/internal/client/dom/elements/class.js
/**
* @param {Element} dom
* @param {boolean | number} is_html
* @param {string | null} value
* @param {string} [hash]
* @param {Record<string, any>} [prev_classes]
* @param {Record<string, any>} [next_classes]
* @returns {Record<string, boolean> | undefined}
*/
function set_class(dom, is_html, value, hash, prev_classes, next_classes) {
	var prev = dom[CLASS_CACHE];
	if (hydrating || prev !== value || prev === void 0 || false) {
		var next_class_name = to_class(value, hash, next_classes);
		if (!hydrating || next_class_name !== get_attribute(dom, "class")) {
			if (next_class_name == null) remove_attribute(dom, "class");
			else if (is_html) dom.className = next_class_name;
			else set_attribute$1(dom, "class", next_class_name);
		}
		/** @type {any} */ dom[CLASS_CACHE] = value;
	} else if (next_classes && prev_classes !== next_classes) for (var key in next_classes) {
		var is_present = !!next_classes[key];
		if (prev_classes == null || is_present !== !!prev_classes[key]) class_list_toggle(dom, key, is_present);
	}
	return next_classes;
}
// ../../node_modules/svelte/src/internal/client/dom/elements/style.js
/**
* @param {Element & ElementCSSInlineStyle} dom
* @param {Record<string, any>} prev
* @param {Record<string, any>} next
* @param {string} [priority]
*/
function update_styles(dom, prev = {}, next, priority) {
	for (var key in next) {
		var value = next[key];
		if (prev[key] !== value) {
			if (next[key] == null) style_remove_property(dom, key);
			else style_set_property(dom, key, value, priority);
		}
	}
}
/**
* @param {Element & ElementCSSInlineStyle} dom
* @param {string | null} value
* @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [prev_styles]
* @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [next_styles]
*/
function set_style(dom, value, prev_styles, next_styles) {
	var prev = dom[STYLE_CACHE];
	if (hydrating || prev !== value || false) {
		var next_style_attr = to_style(value, next_styles);
		if (!hydrating || next_style_attr !== get_attribute(dom, "style")) {
			if (next_style_attr == null) remove_attribute(dom, "style");
			else set_css_text(dom, next_style_attr);
		}
		/** @type {any} */ dom[STYLE_CACHE] = value;
	} else if (next_styles) {
		if (Array.isArray(next_styles)) {
			update_styles(dom, prev_styles?.[0], next_styles[0]);
			update_styles(dom, prev_styles?.[1], next_styles[1], "important");
		} else update_styles(dom, prev_styles, next_styles);
	}
	return next_styles;
}
// ../../node_modules/svelte/src/internal/client/dom/elements/bindings/select.js
/** @import { Batch } from '../../../reactivity/batch.js' */
/**
* Sets the `selected` attribute on an option so form reset can restore it.
* @param {HTMLOptionElement} option
* @param {boolean} selected
*/
function set_selected(option, selected) {
	if (current_renderer) {
		set_renderer_property(current_renderer, option, "selected", selected);
		return;
	}
	if (selected) {
		if (!has_attribute(option, "selected")) set_attribute$1(option, "selected", "");
	} else remove_attribute(option, "selected");
}
/**
* Sets the options a form reset should restore. The first call selects
* them if nothing has set a value, later calls leave the current selection alone.
* @param {HTMLSelectElement} select
* @param {any} value
*/
function set_default_select_value(select, value) {
	var mounting = !("__defaultValue" in select);
	if (!mounting && select.__defaultValue === value) return;
	select.__defaultValue = value;
	apply_default_select_value(select, !mounting || "__value" in select);
}
/**
* Marks the options matching `__defaultValue` as selected. Without `preserve`
* a newly matching option gets selected, as an inserted `<option selected>` would.
* @param {HTMLSelectElement} select
* @param {boolean} preserve
*/
function apply_default_select_value(select, preserve) {
	var value = select.__defaultValue;
	var multiple = select.multiple;
	var values = multiple ? value ?? [] : null;
	if (multiple && !is_array(values)) return;
	var index = select.selectedIndex;
	var selected = preserve && multiple ? new Set(select.selectedOptions) : null;
	for (var option of select.options) {
		var option_value = get_option_value(option);
		set_selected(option, multiple ? values.includes(option_value) : is(option_value, value));
	}
	if (!preserve) return;
	if (selected !== null) for (option of select.options) {
		var was_selected = selected.has(option);
		if (option.selected !== was_selected) option.selected = was_selected;
	}
	else if (select.selectedIndex !== index) select.selectedIndex = index;
}
/**
* Selects the correct option(s) (depending on whether this is a multiple select)
* @template V
* @param {HTMLSelectElement} select
* @param {V} value
* @param {boolean} mounting
*/
function select_option(select, value, mounting = false) {
	if (select.multiple) {
		if (value == void 0) return;
		if (!is_array(value)) return select_multiple_invalid_value();
		for (var option of select.options) option.selected = value.includes(get_option_value(option));
		return;
	}
	for (option of select.options) if (is(get_option_value(option), value)) {
		option.selected = true;
		return;
	}
	if (!mounting || value !== void 0) select.selectedIndex = -1;
}
/**
* Sets up a mutation observer to sync the current selection
* and default to the dom when the options change, for example
* when they are inside an `#each` block. Called once per `<select>`,
* by the compiled output or by `attribute_effect` for spreads.
* @param {HTMLSelectElement} select
*/
function init_select(select) {
	var observer = new MutationObserver((entries) => {
		if (entries.every(is_selectedcontent_mutation)) return;
		if ("__defaultValue" in select) apply_default_select_value(select, false);
		if ("__value" in select) select_option(select, select.__value);
	});
	observer.observe(select, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ["value"]
	});
	teardown(() => {
		observer.disconnect();
	});
}
/** @param {HTMLOptionElement} option */
function get_option_value(option) {
	if ("__value" in option) return option.__value;
	else return option.value;
}
/**
* Returns `true` if the mutation stems from the browser mirroring the selected
* option's content into `<selectedcontent>`, or from us replacing the
* `<selectedcontent>` element with a clone of itself
* @param {MutationRecord} entry
*/
function is_selectedcontent_mutation(entry) {
	if (entry.target.closest("selectedcontent") !== null) return true;
	if (entry.type === "childList") {
		var nodes = [...entry.addedNodes, ...entry.removedNodes];
		return nodes.length > 0 && nodes.every((node) => node.nodeName === "SELECTEDCONTENT");
	}
	return false;
}
// ../../node_modules/svelte/src/internal/client/dom/elements/attributes.js
/** @import { Effect } from '#client' */
/** @import { Blocker } from '../../reactivity/async.js' */
var CLASS = Symbol("class");
var STYLE = Symbol("style");
var IS_CUSTOM_ELEMENT = Symbol("is custom element");
var IS_HTML = Symbol("is html");
var LINK_TAG = IS_XHTML ? "link" : "LINK";
var INPUT_TAG = IS_XHTML ? "input" : "INPUT";
var OPTION_TAG = IS_XHTML ? "option" : "OPTION";
var SELECT_TAG = IS_XHTML ? "select" : "SELECT";
/**
* The value/checked attribute in the template actually corresponds to the defaultValue property, so we need
* to remove it upon hydration to avoid a bug when someone resets the form value.
* @param {HTMLInputElement} input
* @returns {void}
*/
function remove_input_defaults(input) {
	if (!hydrating) return;
	var already_removed = false;
	var remove_defaults = () => {
		if (already_removed) return;
		already_removed = true;
		if (has_attribute(input, "value")) {
			var value = input.value;
			set_attribute(input, "value", null);
			input.value = value;
		}
		if (has_attribute(input, "checked")) {
			var checked = input.checked;
			set_attribute(input, "checked", null);
			input.checked = checked;
		}
	};
	/** @type {any} */ input[FORM_RESET_HANDLER] = remove_defaults;
	queue_micro_task(remove_defaults);
	add_form_reset_listener();
}
/**
* @param {Element} element
* @param {string} attribute
* @param {string | null} value
* @param {boolean} [skip_warning]
*/
function set_attribute(element, attribute, value, skip_warning) {
	var attributes = get_attributes(element);
	if (hydrating) {
		attributes[attribute] = get_attribute(element, attribute);
		if (attribute === "src" || attribute === "srcset" || attribute === "href" && node_name(element) === LINK_TAG) {
			if (!skip_warning);
			return;
		}
	}
	var previous = attributes[attribute];
	if (previous === (attributes[attribute] = value)) return;
	if (value == null) remove_attribute(element, attribute);
	else if (typeof value !== "string" && get_setters(element).has(attribute)) element[attribute] = value;
	else if (!(hydrating && (typeof value === "number" || typeof value === "boolean") && previous === String(value))) set_attribute$1(element, attribute, value);
}
/**
* Spreads attributes onto a DOM element, taking into account the currently set attributes
* @param {Element & ElementCSSInlineStyle} element
* @param {Record<string | symbol, any> | undefined} prev
* @param {Record<string | symbol, any>} next New attributes - this function mutates this object
* @param {string} [css_hash]
* @param {boolean} [should_remove_defaults]
* @param {boolean} [skip_warning]
* @returns {Record<string, any>}
*/
function set_attributes(element, prev, next, css_hash, should_remove_defaults = false, skip_warning = false) {
	if (hydrating && should_remove_defaults && node_name(element) === INPUT_TAG) {
		if (!("defaultValue" in next || "defaultChecked" in next)) remove_input_defaults(element);
	}
	var attributes = get_attributes(element);
	var is_custom_element = attributes[IS_CUSTOM_ELEMENT];
	var preserve_attribute_case = !attributes[IS_HTML];
	let is_hydrating_custom_element = hydrating && is_custom_element;
	if (is_hydrating_custom_element) set_hydrating(false);
	var current = prev || {};
	var is_option_element = node_name(element) === OPTION_TAG;
	var is_select_element = node_name(element) === SELECT_TAG;
	try {
		for (var key in prev) if (!(key in next) && key[0] + key[1] !== "$$") next[key] = null;
		if (next.class) next.class = clsx(next.class);
		else if (css_hash || next[CLASS]) next.class = null;
		if (next[STYLE]) next.style ??= null;
		var setters = get_setters(element);
		if (current_renderer == null && node_name(element) === INPUT_TAG && "type" in next && ("value" in next || "__value" in next)) {
			var type = next.type;
			if (type !== current.type || type === void 0 && element.hasAttribute("type")) {
				current.type = type;
				set_attribute(element, "type", type, skip_warning);
			}
		}
		for (const key in next) {
			let value = next[key];
			if (is_option_element && key === "value" && value == null) {
				element.value = element.__value = "";
				current[key] = value;
				continue;
			}
			if (key === "class") {
				set_class(element, current_renderer == null && element.namespaceURI === "http://www.w3.org/1999/xhtml", value, css_hash, prev?.[CLASS], next[CLASS]);
				current[key] = value;
				current[CLASS] = next[CLASS];
				continue;
			}
			if (key === "style") {
				set_style(element, value, prev?.[STYLE], next[STYLE]);
				current[key] = value;
				current[STYLE] = next[STYLE];
				continue;
			}
			var prev_value = current[key];
			if (value === prev_value && !(value === void 0 && has_attribute(element, key))) continue;
			current[key] = value;
			var prefix = key[0] + key[1];
			if (prefix === "$$") continue;
			if (prefix !== "on" && key.length > 2 && prefix.toLowerCase() === "on") continue;
			if (prefix === "on") {
				/** @type {{ capture?: true }} */
				const opts = {};
				const event_handle_key = "$$" + key;
				let event_name = key.slice(2);
				var is_delegated = current_renderer == null && can_delegate_event(event_name);
				if (is_capture_event(event_name)) {
					event_name = event_name.slice(0, -7);
					opts.capture = true;
				}
				if (!is_delegated && prev_value) {
					if (value != null) continue;
					remove_event_listener(element, event_name, current[event_handle_key], opts);
					current[event_handle_key] = null;
				}
				if (is_delegated) {
					delegated(event_name, element, value);
					delegate([event_name]);
				} else if (value != null) {
					/**
					* @this {any}
					* @param {...any} args
					*/
					function handle(...args) {
						current[key].apply(this, args);
					}
					current[event_handle_key] = create_event(event_name, element, handle, opts);
				}
			} else if (key === "style") set_attribute(element, key, value);
			else if (key === "autofocus") {
				if (current_renderer == null) autofocus(element, Boolean(value));
				else if (value) set_attribute$1(element, key, value);
				else remove_attribute(element, key);
			} else if (!is_custom_element && (key === "__value" || key === "value" && value != null)) {
				element.__value = value;
				if (prev_value == null || current_renderer != null || typeof value !== "string" || element.value !== value) set_element_value(element, value);
			} else if (key === "selected" && is_option_element) set_selected(element, value);
			else {
				var name = key;
				if (!preserve_attribute_case) name = normalize_attribute(name);
				var is_default = name === "defaultValue" || name === "defaultChecked";
				if (is_select_element && name === "defaultValue") continue;
				if (value == null && !is_custom_element && !is_default) {
					attributes[key] = null;
					if ((name === "value" || name === "checked") && current_renderer == null) {
						let input = element;
						const use_default = prev === void 0;
						if (name === "value") {
							let previous = input.defaultValue;
							remove_attribute(input, name);
							set_element_default_value(input, previous);
							set_element_value(input, input.__value = use_default ? previous : null);
						} else {
							let previous = input.defaultChecked;
							remove_attribute(input, name);
							set_element_default_checked(input, previous);
							set_element_checked(input, use_default ? previous : false);
						}
					} else {
						remove_attribute(element, key);
						if (name === "value") element.__value = null;
					}
				} else if (is_default && current_renderer != null) {
					if (name === "defaultValue") set_element_default_value(element, value);
					else set_element_default_checked(element, value);
					if (name in attributes) attributes[name] = UNINITIALIZED;
				} else if (is_default || (is_custom_element || typeof value !== "string") && setters.has(name)) {
					element[name] = value;
					if (name in attributes) attributes[name] = UNINITIALIZED;
				} else if (current_renderer != null || typeof value !== "function") set_attribute(element, name, value, skip_warning);
			}
		}
	} finally {
		if (is_hydrating_custom_element) set_hydrating(true);
	}
	return current;
}
/**
* @param {Element & ElementCSSInlineStyle} element
* @param {(...expressions: any) => Record<string | symbol, any>} fn
* @param {Array<() => any>} sync
* @param {Array<() => Promise<any>>} async
* @param {Blocker[]} blockers
* @param {string} [css_hash]
* @param {boolean} [should_remove_defaults]
* @param {boolean} [skip_warning]
*/
function attribute_effect(element, fn, sync = [], async = [], blockers = [], css_hash, should_remove_defaults = false, skip_warning = false) {
	flatten(blockers, sync, async, (values) => {
		/** @type {Record<string | symbol, any> | undefined} */
		var prev = void 0;
		/** @type {Record<symbol, Effect>} */
		var effects = {};
		var is_select = node_name(element) === SELECT_TAG;
		var inited = false;
		managed(() => {
			var next = fn(...values.map(get));
			/** @type {Record<string | symbol, any>} */
			var current = set_attributes(element, prev, next, css_hash, should_remove_defaults, skip_warning);
			if (inited && is_select) {
				var select = element;
				if ("defaultValue" in next) set_default_select_value(select, next.defaultValue);
				if ("value" in next) select_option(select, next.value);
			}
			for (let symbol of Object.getOwnPropertySymbols(effects)) if (!next[symbol]) destroy_effect(effects[symbol]);
			for (let symbol of Object.getOwnPropertySymbols(next)) {
				var n = next[symbol];
				if (symbol.description === "@attach" && (!prev || n !== prev[symbol])) {
					if (effects[symbol]) destroy_effect(effects[symbol]);
					effects[symbol] = branch(() => attach(element, () => n));
				}
				current[symbol] = n;
			}
			prev = current;
		});
		if (is_select) {
			var select = element;
			effect(() => {
				var attrs = prev;
				if ("defaultValue" in attrs) set_default_select_value(select, attrs.defaultValue);
				select_option(select, attrs.value, true);
				init_select(select);
			});
		}
		inited = true;
	});
}
/**
*
* @param {Element} element
*/
function get_attributes(element) {
	return element[ATTRIBUTES_CACHE] ??= {
		[IS_CUSTOM_ELEMENT]: node_name(element).includes("-"),
		[IS_HTML]: current_renderer == null && element.namespaceURI === "http://www.w3.org/1999/xhtml"
	};
}
/** @type {Map<string, Set<string>>} */
var setters_cache = /* @__PURE__ */ new Map();
var empty_setters = /* @__PURE__ */ new Set();
/** @param {Element} element */
function get_setters(element) {
	if (current_renderer) return empty_setters;
	var is = get_attribute(element, "is");
	var cache_key = is || node_name(element);
	var setters = setters_cache.get(cache_key);
	if (setters) return setters;
	setters = /* @__PURE__ */ new Set();
	if (!customElements || !(is || cache_key.includes("-")) || customElements.get(is || cache_key.toLowerCase())) setters_cache.set(cache_key, setters);
	var descriptors;
	var proto = element;
	var element_proto = Element.prototype;
	while (element_proto !== proto) {
		descriptors = get_descriptors(proto);
		for (var key in descriptors) if (descriptors[key].set && key !== "innerHTML" && key !== "textContent" && key !== "innerText") setters.add(key);
		proto = get_prototype_of(proto);
	}
	return setters;
}
// ../../node_modules/svelte/src/internal/client/dom/elements/bindings/input.js
/** @import { Batch } from '../../../reactivity/batch.js' */
/**
* @param {HTMLInputElement} input
* @param {() => unknown} get
* @param {(value: unknown) => void} set
* @returns {void}
*/
function bind_value(input, get, set = get) {
	var batches = /* @__PURE__ */ new WeakSet();
	listen_to_event_and_reset_event(input, "input", async (is_reset) => {
		/** @type {any} */
		var value = is_reset ? input.defaultValue : input.value;
		value = is_numberlike_input(input) ? to_number(value) : value;
		set(value);
		if (current_batch !== null) batches.add(current_batch);
		await tick();
		if (value !== (value = get())) {
			var start = input.selectionStart;
			var end = input.selectionEnd;
			var length = input.value.length;
			input.value = value ?? "";
			if (end !== null) {
				var new_length = input.value.length;
				if (start === end && end === length && new_length > length) {
					input.selectionStart = new_length;
					input.selectionEnd = new_length;
				} else {
					input.selectionStart = start;
					input.selectionEnd = Math.min(end, new_length);
				}
			}
		}
	});
	if (hydrating && input.defaultValue !== input.value || untrack(get) == null && input.value) {
		set(is_numberlike_input(input) ? to_number(input.value) : input.value);
		if (current_batch !== null) batches.add(current_batch);
	}
	render_effect(() => {
		var value = get();
		if (input === document.activeElement) {
			if (batches.has(view_batch)) return;
		}
		if (is_numberlike_input(input) && value === to_number(input.value)) return;
		if (input.type === "date" && !value && !input.value) return;
		if (value !== input.value) input.value = value ?? "";
	});
}
/**
* @param {HTMLInputElement} input
*/
function is_numberlike_input(input) {
	var type = input.type;
	return type === "number" || type === "range";
}
/**
* @param {string} value
*/
function to_number(value) {
	return value === "" ? null : +value;
}
// ../../node_modules/svelte/src/internal/client/dom/elements/bindings/this.js
/** @import { ComponentContext, Effect } from '#client' */
/**
* @param {any} bound_value
* @param {Element} element_or_component
* @returns {boolean}
*/
function is_bound_this(bound_value, element_or_component) {
	return bound_value === element_or_component || bound_value?.[STATE_SYMBOL] === element_or_component;
}
/**
* @param {any} element_or_component
* @param {(value: unknown, ...parts: unknown[]) => void} update
* @param {(...parts: unknown[]) => unknown} get_value
* @param {() => unknown[]} [get_parts] Set if the this binding is used inside an each block,
* 										returns all the parts of the each block context that are used in the expression
* @returns {void}
*/
function bind_this(element_or_component = mark_as_component(), update, get_value, get_parts) {
	var component_effect = component_context.r;
	var parent = active_effect;
	effect(() => {
		/** @type {unknown[]} */
		var old_parts;
		/** @type {unknown[]} */
		var parts;
		render_effect(() => {
			old_parts = parts;
			parts = get_parts?.() || [];
			untrack(() => {
				if (!is_bound_this(get_value(...parts), element_or_component)) {
					update(element_or_component, ...parts);
					if (old_parts && is_bound_this(get_value(...old_parts), element_or_component)) update(null, ...old_parts);
				}
			});
		});
		return () => {
			let p = parent;
			while (p !== component_effect && p.parent !== null && p.parent.f & 33554432) p = p.parent;
			const teardown = () => {
				if (parts && is_bound_this(get_value(...parts), element_or_component)) update(null, ...parts);
			};
			const original_teardown = p.teardown;
			p.teardown = () => {
				teardown();
				original_teardown?.();
			};
		};
	});
	return element_or_component;
}
// ../../node_modules/svelte/src/internal/client/reactivity/store.js
/**
* Whether or not the prop currently being read is a store binding, as in
* `<Child bind:x={$y} />`. If it is, we treat the prop as mutable even in
* runes mode, and skip `binding_property_non_reactive` validation
*/
var is_store_binding = false;
/**
* Returns a tuple that indicates whether `fn()` reads a prop that is a store binding.
* Used to prevent `binding_property_non_reactive` validation false positives and
* ensure that these props are treated as mutable even in runes mode
* @template T
* @param {() => T} fn
* @returns {[T, boolean]}
*/
function capture_store_binding(fn) {
	var previous_is_store_binding = is_store_binding;
	try {
		is_store_binding = false;
		return [fn(), is_store_binding];
	} finally {
		is_store_binding = previous_is_store_binding;
	}
}
// ../../node_modules/svelte/src/internal/client/reactivity/props.js
/** @import { Derived, Effect, Source } from './types.js' */
/**
* The proxy handler for spread props. Handles the incoming array of props
* that looks like `() => { dynamic: props }, { static: prop }, ..` and wraps
* them so that the whole thing is passed to the component as the `$$props` argument.
* @type {ProxyHandler<{ props: Array<Record<string | symbol, unknown> | (() => Record<string | symbol, unknown>)> }>}}
*/
var spread_props_handler = {
	get(target, key) {
		let i = target.props.length;
		while (i--) {
			let p = target.props[i];
			if (is_function(p)) p = p();
			if (typeof p === "object" && p !== null && key in p) return p[key];
		}
	},
	set(target, key, value) {
		let i = target.props.length;
		while (i--) {
			let p = target.props[i];
			if (is_function(p)) p = p();
			const desc = get_descriptor(p, key);
			if (desc && desc.set) {
				desc.set(value);
				return true;
			}
		}
		return false;
	},
	getOwnPropertyDescriptor(target, key) {
		let i = target.props.length;
		while (i--) {
			let p = target.props[i];
			if (is_function(p)) p = p();
			if (typeof p === "object" && p !== null && key in p) {
				const descriptor = get_descriptor(p, key);
				if (descriptor && !descriptor.configurable) descriptor.configurable = true;
				return descriptor;
			}
		}
	},
	has(target, key) {
		if (key === STATE_SYMBOL || key === LEGACY_PROPS) return false;
		for (let p of target.props) {
			if (is_function(p)) p = p();
			if (p != null && key in p) return true;
		}
		return false;
	},
	ownKeys(target) {
		/** @type {Array<string | symbol>} */
		const keys = [];
		for (let p of target.props) {
			if (is_function(p)) p = p();
			if (!p) continue;
			for (const key in p) if (!keys.includes(key)) keys.push(key);
			for (const key of Object.getOwnPropertySymbols(p)) if (!keys.includes(key)) keys.push(key);
		}
		return keys;
	}
};
/**
* @param {Array<Record<string, unknown> | (() => Record<string, unknown>)>} props
* @returns {any}
*/
function spread_props(...props) {
	return new Proxy({ props }, spread_props_handler);
}
/**
* This function is responsible for synchronizing a possibly bound prop with the inner component state.
* It is used whenever the compiler sees that the component writes to the prop, or when it has a default prop_value.
* @template V
* @param {Record<string, unknown>} props
* @param {string} key
* @param {number} flags
* @param {V | (() => V)} [fallback]
* @returns {(() => V | ((arg: V) => V) | ((arg: V, mutation: boolean) => V))}
*/
function prop(props, key, flags, fallback) {
	var runes = true;
	var bindable = (flags & 8) !== 0;
	var lazy = (flags & 16) !== 0;
	var fallback_value = fallback;
	var fallback_dirty = true;
	var fallback_signal = void 0;
	var get_fallback = () => {
		if (lazy && runes) {
			fallback_signal ??= /* @__PURE__ */ derived(fallback);
			return get(fallback_signal);
		}
		if (fallback_dirty) {
			fallback_dirty = false;
			fallback_value = lazy ? untrack(fallback) : fallback;
		}
		return fallback_value;
	};
	/** @type {((v: V) => void) | undefined} */
	let setter;
	if (bindable) {
		var is_entry_props = STATE_SYMBOL in props || LEGACY_PROPS in props;
		setter = get_descriptor(props, key)?.set ?? (is_entry_props && key in props ? (v) => props[key] = v : void 0);
	}
	/** @type {V} */
	var initial_value;
	var is_store_sub = false;
	if (bindable) [initial_value, is_store_sub] = capture_store_binding(() => props[key]);
	else initial_value = props[key];
	if (initial_value === void 0 && fallback !== void 0) {
		initial_value = get_fallback();
		if (setter) {
			if (runes) props_invalid_value(key);
			setter(initial_value);
		}
	}
	/** @type {() => V} */
	var getter;
	if (runes) getter = () => {
		var value = props[key];
		if (value === void 0) return get_fallback();
		fallback_dirty = true;
		return value;
	};
	else getter = () => {
		var value = props[key];
		if (value !== void 0) fallback_value = void 0;
		return value === void 0 ? fallback_value : value;
	};
	if (runes && (flags & 4) === 0) return getter;
	if (setter) {
		var legacy_parent = props.$$legacy;
		return (function(value, mutation) {
			if (arguments.length > 0) {
				if (!runes || !mutation || legacy_parent || is_store_sub)
 /** @type {Function} */ setter(mutation ? getter() : value);
				return value;
			}
			return getter();
		});
	}
	var d = ((flags & 1) !== 0 ? derived : derived_safe_equal)(getter);
	if (bindable) get(d);
	var parent_effect = active_effect;
	return (function(value, mutation) {
		if (arguments.length > 0) {
			const new_value = mutation ? get(d) : runes && bindable ? proxy(value) : value;
			set(d, new_value);
			if (fallback_value !== void 0) fallback_value = new_value;
			return value;
		}
		if ((parent_effect.f & 16384) !== 0) return d.v;
		return get(d);
	});
}
// ../../node_modules/svelte/src/legacy/legacy-client.js
/** @import { ComponentConstructorOptions, ComponentType, SvelteComponent, Component } from 'svelte' */
/**
* Takes the same options as a Svelte 4 component and the component function and returns a Svelte 4 compatible component.
*
* @deprecated Use this only as a temporary solution to migrate your imperative component code to Svelte 5.
*
* @template {Record<string, any>} Props
* @template {Record<string, any>} Exports
* @template {Record<string, any>} Events
* @template {Record<string, any>} Slots
*
* @param {ComponentConstructorOptions<Props> & {
* 	component: ComponentType<SvelteComponent<Props, Events, Slots>> | Component<Props>;
* }} options
* @returns {SvelteComponent<Props, Events, Slots> & Exports}
*/
function createClassComponent(options) {
	return new Svelte4Component(options);
}
/**
* Support using the component as both a class and function during the transition period
* @typedef  {{new (o: ComponentConstructorOptions): SvelteComponent;(...args: Parameters<Component<Record<string, any>>>): ReturnType<Component<Record<string, any>, Record<string, any>>>;}} LegacyComponentType
*/
var Svelte4Component = class {
	/** @type {any} */
	#events;
	/** @type {Record<string, any>} */
	#instance;
	/**
	* @param {ComponentConstructorOptions & {
	*  component: any;
	* }} options
	*/
	constructor(options) {
		var sources = /* @__PURE__ */ new Map();
		/**
		* @param {string | symbol} key
		* @param {unknown} value
		*/
		var add_source = (key, value) => {
			var s = /* @__PURE__ */ mutable_source(value, false, false);
			sources.set(key, s);
			return s;
		};
		const props = new Proxy({
			...options.props || {},
			$$events: {}
		}, {
			get(target, prop) {
				return get(sources.get(prop) ?? add_source(prop, Reflect.get(target, prop)));
			},
			has(target, prop) {
				if (prop === LEGACY_PROPS) return true;
				get(sources.get(prop) ?? add_source(prop, Reflect.get(target, prop)));
				return Reflect.has(target, prop);
			},
			set(target, prop, value) {
				set(sources.get(prop) ?? add_source(prop, value), value);
				return Reflect.set(target, prop, value);
			}
		});
		const render_options = {
			target: options.target,
			anchor: options.anchor,
			props,
			context: options.context,
			intro: options.intro ?? false,
			recover: options.recover,
			transformError: options.transformError
		};
		this.#instance = options.hydrate ? hydrate(options.component, render_options) : mount(options.component, render_options);
		if (!options?.props?.$$host || options.sync === false) flushSync();
		this.#events = props.$$events;
		for (const key of Object.keys(this.#instance)) {
			if (key === "$set" || key === "$destroy" || key === "$on") continue;
			define_property(this, key, {
				get() {
					return this.#instance[key];
				},
				/** @param {any} value */
				set(value) {
					this.#instance[key] = value;
				},
				enumerable: true
			});
		}
		this.#instance.$set = (next) => {
			Object.assign(props, next);
		};
		this.#instance.$destroy = () => {
			unmount(this.#instance);
		};
	}
	/** @param {Record<string, any>} props */
	$set(props) {
		this.#instance.$set(props);
	}
	/**
	* @param {string} event
	* @param {(...args: any[]) => any} callback
	* @returns {any}
	*/
	$on(event, callback) {
		this.#events[event] = this.#events[event] || [];
		/** @param {any[]} args */
		const cb = (...args) => callback.call(this, ...args);
		this.#events[event].push(cb);
		return () => {
			this.#events[event] = this.#events[event].filter(
				/** @param {any} fn */
				(fn) => fn !== cb
			);
		};
	}
	$destroy() {
		this.#instance.$destroy();
	}
};
// ../../node_modules/svelte/src/internal/client/dom/elements/custom-element.js
/**
* @typedef {Object} CustomElementPropDefinition
* @property {string} [attribute]
* @property {boolean} [reflect]
* @property {'String'|'Boolean'|'Number'|'Array'|'Object'} [type]
*/
/** @type {any} */
var SvelteElement;
if (typeof HTMLElement === "function") SvelteElement = class extends HTMLElement {
	/** The Svelte component constructor */
	$$ctor;
	/** Slots */
	$$s;
	/** @type {any} The Svelte component instance */
	$$c;
	/** Whether or not the custom element is connected */
	$$cn = false;
	/** @type {Record<string, any>} Component props data */
	$$d = {};
	/** `true` if currently in the process of reflecting component props back to attributes */
	$$r = false;
	/** @type {Record<string, CustomElementPropDefinition>} Props definition (name, reflected, type etc) */
	$$p_d = {};
	/** @type {Record<string, EventListenerOrEventListenerObject[]>} Event listeners */
	$$l = {};
	/** @type {Map<EventListenerOrEventListenerObject, Function>} Event listener unsubscribe functions */
	$$l_u = /* @__PURE__ */ new Map();
	/** @type {any} The managed render effect for reflecting attributes */
	$$me;
	/** @type {ShadowRoot | null} The ShadowRoot of the custom element */
	$$shadowRoot = null;
	/**
	* @param {*} $$componentCtor
	* @param {*} $$slots
	* @param {ShadowRootInit | undefined} shadow_root_init
	*/
	constructor($$componentCtor, $$slots, shadow_root_init) {
		super();
		this.$$ctor = $$componentCtor;
		this.$$s = $$slots;
		if (shadow_root_init) this.$$shadowRoot = this.attachShadow(shadow_root_init);
	}
	/**
	* @param {string} type
	* @param {EventListenerOrEventListenerObject} listener
	* @param {boolean | AddEventListenerOptions} [options]
	*/
	addEventListener(type, listener, options) {
		this.$$l[type] = this.$$l[type] || [];
		this.$$l[type].push(listener);
		if (this.$$c) {
			const unsub = this.$$c.$on(type, listener);
			this.$$l_u.set(listener, unsub);
		}
		super.addEventListener(type, listener, options);
	}
	/**
	* @param {string} type
	* @param {EventListenerOrEventListenerObject} listener
	* @param {boolean | AddEventListenerOptions} [options]
	*/
	removeEventListener(type, listener, options) {
		super.removeEventListener(type, listener, options);
		if (this.$$c) {
			const unsub = this.$$l_u.get(listener);
			if (unsub) {
				unsub();
				this.$$l_u.delete(listener);
			}
		}
	}
	async connectedCallback() {
		this.$$cn = true;
		if (!this.$$c) {
			await Promise.resolve();
			if (!this.$$cn || this.$$c) return;
			/** @param {string} name */
			function create_slot(name) {
				/**
				* @param {Element} anchor
				*/
				return (anchor) => {
					const slot = create_element("slot");
					if (name !== "default") slot.name = name;
					append(anchor, slot);
				};
			}
			/** @type {Record<string, any>} */
			const $$slots = {};
			const existing_slots = get_custom_elements_slots(this);
			for (const name of this.$$s) if (name in existing_slots) {
				if (name === "default" && !this.$$d.children) {
					this.$$d.children = create_slot(name);
					$$slots.default = true;
				} else $$slots[name] = create_slot(name);
			}
			for (const attribute of this.attributes) {
				const name = this.$$g_p(attribute.name);
				if (!(name in this.$$d)) this.$$d[name] = get_custom_element_value(name, attribute.value, this.$$p_d, "toProp");
			}
			for (const key in this.$$p_d) if (!(key in this.$$d) && this[key] !== void 0) {
				this.$$d[key] = this[key];
				delete this[key];
			}
			this.$$c = createClassComponent({
				component: this.$$ctor,
				target: this.$$shadowRoot || this,
				props: {
					...this.$$d,
					$$slots,
					$$host: this
				}
			});
			this.$$me = effect_root(() => {
				render_effect(() => {
					this.$$r = true;
					for (const key of object_keys(this.$$c)) {
						if (!this.$$p_d[key]?.reflect) continue;
						this.$$d[key] = this.$$c[key];
						const attribute_value = get_custom_element_value(key, this.$$d[key], this.$$p_d, "toAttribute");
						if (attribute_value == null) this.removeAttribute(this.$$p_d[key].attribute || key);
						else this.setAttribute(this.$$p_d[key].attribute || key, attribute_value);
					}
					this.$$r = false;
				});
			});
			for (const type in this.$$l) for (const listener of this.$$l[type]) {
				const unsub = this.$$c.$on(type, listener);
				this.$$l_u.set(listener, unsub);
			}
			this.$$l = {};
		}
	}
	/**
	* @param {string} attr
	* @param {string} _oldValue
	* @param {string} newValue
	*/
	attributeChangedCallback(attr, _oldValue, newValue) {
		if (this.$$r) return;
		attr = this.$$g_p(attr);
		this.$$d[attr] = get_custom_element_value(attr, newValue, this.$$p_d, "toProp");
		this.$$c?.$set({ [attr]: this.$$d[attr] });
	}
	disconnectedCallback() {
		this.$$cn = false;
		Promise.resolve().then(() => {
			if (!this.$$cn && this.$$c) {
				this.$$c.$destroy();
				this.$$me();
				this.$$c = void 0;
			}
		});
	}
	/**
	* @param {string} attribute_name
	*/
	$$g_p(attribute_name) {
		return object_keys(this.$$p_d).find((key) => this.$$p_d[key].attribute === attribute_name || !this.$$p_d[key].attribute && key.toLowerCase() === attribute_name) || attribute_name;
	}
};
/**
* @param {string} prop
* @param {any} value
* @param {Record<string, CustomElementPropDefinition>} props_definition
* @param {'toAttribute' | 'toProp'} [transform]
*/
function get_custom_element_value(prop, value, props_definition, transform) {
	const type = props_definition[prop]?.type;
	value = type === "Boolean" && typeof value !== "boolean" ? value != null : value;
	if (!transform || !props_definition[prop]) return value;
	else if (transform === "toAttribute") switch (type) {
		case "Object":
		case "Array": return value == null ? null : JSON.stringify(value);
		case "Boolean": return value ? "" : null;
		case "Number": return value == null ? null : value;
		default: return value;
	}
	else switch (type) {
		case "Object":
		case "Array": return value && JSON.parse(value);
		case "Boolean": return value;
		case "Number": return value != null ? +value : value;
		default: return value;
	}
}
/**
* @param {HTMLElement} element
*/
function get_custom_elements_slots(element) {
	/** @type {Record<string, true>} */
	const result = {};
	element.childNodes.forEach((node) => {
		result[node.slot || "default"] = true;
	});
	return result;
}
/**
* @internal
*
* Turn a Svelte component into a custom element.
* @param {any} Component  A Svelte component function
* @param {Record<string, CustomElementPropDefinition>} props_definition  The props to observe
* @param {string[]} slots  The slots to create
* @param {string[]} exports  Explicitly exported values, other than props
* @param {ShadowRootInit | undefined} shadow_root_init  Options passed to shadow DOM constructor
* @param {(ce: new () => HTMLElement) => new () => HTMLElement} [extend]
*/
function create_custom_element(Component, props_definition, slots, exports, shadow_root_init, extend) {
	let Class = class extends SvelteElement {
		constructor() {
			super(Component, slots, shadow_root_init);
			this.$$p_d = props_definition;
		}
		static get observedAttributes() {
			return object_keys(props_definition).map((key) => (props_definition[key].attribute || key).toLowerCase());
		}
	};
	object_keys(props_definition).forEach((prop) => {
		define_property(Class.prototype, prop, {
			get() {
				return this.$$c && prop in this.$$c ? this.$$c[prop] : this.$$d[prop];
			},
			set(value) {
				value = get_custom_element_value(prop, value, props_definition);
				this.$$d[prop] = value;
				var component = this.$$c;
				if (component) {
					if (get_descriptor(component, prop)?.get) component[prop] = value;
					else component.$set({ [prop]: value });
				}
			}
		});
	});
	exports.forEach((property) => {
		define_property(Class.prototype, property, { get() {
			return this.$$c?.[property];
		} });
	});
	if (extend) Class = extend(Class);
	Component.element = Class;
	return Class;
}
// ../ui/src/components/Toggle.svelte
var root$37 = /* @__PURE__ */ from_html(`<button role="switch"><span class="word svelte-zewifn" data-part="word"> </span> <span class="track svelte-zewifn" data-part="track"><span class="lit svelte-zewifn" data-part="lit"></span> <span class="knob svelte-zewifn" data-part="knob"><span class="gem svelte-zewifn" data-part="gem"></span></span></span></button>`);
function Toggle($$anchor, $$props) {
	push($$props, true);
	let checked = prop($$props, "checked", 15, false), labels = prop($$props, "labels", 19, () => ["Off", "On"]), selected = prop($$props, "selected", 3, false), busy = prop($$props, "busy", 3, false), disabled = prop($$props, "disabled", 3, false), label = prop($$props, "label", 3, "");
	function flip() {
		if (disabled()) return;
		checked(!checked());
		$$props.onchange?.(checked());
	}
	var $$exports = { flip };
	var button = root$37();
	let classes;
	var text = only_child(child(button), true);
	next(2);
	reset(button);
	template_effect(() => {
		classes = set_class(button, 1, "toggle svelte-zewifn", null, classes, {
			on: checked(),
			selected: selected(),
			busy: busy()
		});
		set_attribute(button, "aria-busy", busy());
		set_attribute(button, "aria-checked", checked());
		set_attribute(button, "aria-label", label());
		button.disabled = disabled();
		set_text(text, checked() ? labels()[1] : labels()[0]);
	});
	delegated("click", button, flip);
	append($$anchor, button);
	return pop($$exports);
}
delegate(["click"]);
// src/early.js
function hasSetter(object, key) {
	for (let at = Object.getPrototypeOf(object); at; at = Object.getPrototypeOf(at)) {
		const found = Object.getOwnPropertyDescriptor(at, key);
		if (found) return !!found.set;
	}
	return false;
}
function early(Element) {
	return class extends Element {
		connectedCallback() {
			for (const key of Object.keys(this)) {
				if (!hasSetter(this, key)) continue;
				const value = this[key];
				delete this[key];
				this[key] = value;
			}
			return super.connectedCallback();
		}
	};
}
// src/Toggle.ce.svelte
function Toggle_ce($$anchor, $$props) {
	push($$props, true);
	let checked = prop($$props, "checked", 7), selected = prop($$props, "selected", 7), disabled = prop($$props, "disabled", 7), label = prop($$props, "label", 7);
	const host = $$props.$$host;
	let inner;
	function flip() {
		inner?.flip();
	}
	user_effect(() => {
		const down = (event) => {
			if (event.key !== "Enter" && event.key !== " " || !event.target.closest?.("[role=switch]")) return;
			event.preventDefault();
			event.stopPropagation();
			if (!event.repeat) inner?.flip();
		};
		const up = (event) => {
			if (event.key === " " && event.target.closest?.("[role=switch]")) event.preventDefault();
		};
		host.addEventListener("keydown", down);
		host.addEventListener("keyup", up);
		return () => {
			host.removeEventListener("keydown", down);
			host.removeEventListener("keyup", up);
		};
	});
	function changed(value) {
		checked(value);
		host.dispatchEvent(new CustomEvent("change", {
			detail: { checked: value },
			bubbles: true
		}));
	}
	var $$exports = {
		flip,
		get checked() {
			return checked();
		},
		set checked($$value) {
			checked($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
			flushSync();
		},
		get disabled() {
			return disabled();
		},
		set disabled($$value) {
			disabled($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		}
	};
	bind_this(Toggle($$anchor, {
		get checked() {
			return checked();
		},
		get selected() {
			return selected();
		},
		get disabled() {
			return disabled();
		},
		get label() {
			return label();
		},
		onchange: changed
	}), ($$value) => inner = $$value, () => inner);
	return pop($$exports);
}
customElements.define("ls-toggle", create_custom_element(Toggle_ce, {
	checked: {
		reflect: true,
		type: "Boolean"
	},
	selected: { type: "Boolean" },
	disabled: { type: "Boolean" },
	label: { type: "String" }
}, [], ["flip"], void 0, early));
// ../ui/src/components/Slider.svelte
var root$36 = /* @__PURE__ */ from_html(`<span class="tick svelte-1covz5u" data-part="tick"></span>`);
var root_1$23 = /* @__PURE__ */ from_html(`<div role="slider" tabindex="-1"><div class="track svelte-1covz5u" data-part="track"><div class="fill svelte-1covz5u" data-part="fill"></div> <!> <div class="thumb svelte-1covz5u" data-part="thumb"></div></div></div>`);
function Slider($$anchor, $$props) {
	push($$props, true);
	let value = prop($$props, "value", 15, 0), min = prop($$props, "min", 3, 0), max = prop($$props, "max", 3, 100), step = prop($$props, "step", 3, 1), ticks = prop($$props, "ticks", 3, 0), selected = prop($$props, "selected", 3, false), disabled = prop($$props, "disabled", 3, false), label = prop($$props, "label", 3, "");
	let track;
	let dragging = /* @__PURE__ */ state(false);
	let activeDrop = null;
	const part = /* @__PURE__ */ user_derived(() => max() > min() ? Math.min(1, Math.max(0, (value() - min()) / (max() - min()))) : 0);
	onMount(() => () => activeDrop?.());
	function set$1(next) {
		const s = Number.isFinite(step()) && step() > 0 ? step() : 1;
		const stepped = Math.round((Math.min(max(), Math.max(min(), next)) - min()) / s) * s + min();
		const clean = +Math.min(max(), stepped).toFixed(6);
		if (clean === value()) return;
		value(clean);
		$$props.onchange?.(clean);
	}
	function nudge(by) {
		const s = Number.isFinite(step()) && step() > 0 ? step() : 1;
		if (!disabled()) set$1(value() + by * s);
	}
	function follow(event) {
		if (!track) return;
		const box = track.getBoundingClientRect();
		if (box.width <= 0) return;
		set$1(min() + (event.clientX - box.left) / box.width * (max() - min()));
	}
	function grab(event) {
		if (disabled() || event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		activeDrop?.();
		follow(event);
		set(dragging, true);
		const drop = () => {
			set(dragging, false);
			activeDrop = null;
			window.removeEventListener("mousemove", follow);
			window.removeEventListener("mouseup", drop);
			window.removeEventListener("blur", drop);
		};
		activeDrop = drop;
		window.addEventListener("mousemove", follow);
		window.addEventListener("mouseup", drop);
		window.addEventListener("blur", drop);
	}
	var $$exports = { nudge };
	var div = root_1$23();
	let classes;
	var div_1 = child(div);
	var div_2 = child(div_1);
	let styles;
	var node = sibling(div_2, 2);
	each(node, 17, () => ({ length: ticks() > 1 ? ticks() - 1 : 0 }), index, ($$anchor, _, at) => {
		var span = root$36();
		let styles_1;
		template_effect(() => styles_1 = set_style(span, "", styles_1, { left: `${(at + 1) / ticks() * 100}%` }));
		append($$anchor, span);
	});
	var div_3 = sibling(node, 2);
	let styles_2;
	reset(div_1);
	bind_this(div_1, ($$value) => track = $$value, () => track);
	reset(div);
	template_effect(() => {
		classes = set_class(div, 1, "slider svelte-1covz5u", null, classes, {
			selected: selected(),
			disabled: disabled(),
			dragging: get(dragging)
		});
		set_attribute(div, "aria-label", label());
		set_attribute(div, "aria-valuemin", min());
		set_attribute(div, "aria-valuemax", max());
		set_attribute(div, "aria-valuenow", value());
		set_attribute(div, "aria-disabled", disabled());
		styles = set_style(div_2, "", styles, { width: `${get(part) * 100}%` });
		styles_2 = set_style(div_3, "", styles_2, { left: `${get(part) * 100}%` });
	});
	delegated("mousedown", div, grab);
	append($$anchor, div);
	return pop($$exports);
}
delegate(["mousedown"]);
// src/Slider.ce.svelte
function Slider_ce($$anchor, $$props) {
	push($$props, true);
	let value = prop($$props, "value", 7), min = prop($$props, "min", 7), max = prop($$props, "max", 7), step = prop($$props, "step", 7), ticks = prop($$props, "ticks", 7), selected = prop($$props, "selected", 7), disabled = prop($$props, "disabled", 7), label = prop($$props, "label", 7);
	const host = $$props.$$host;
	let inner;
	function nudge(by) {
		inner?.nudge(by);
	}
	user_effect(() => {
		host.querySelector("[role=slider]")?.setAttribute("tabindex", disabled() ? "-1" : "0");
	});
	user_effect(() => {
		const down = (event) => {
			if (disabled() || event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
			event.preventDefault();
			event.stopPropagation();
			inner?.nudge(event.key === "ArrowLeft" ? -1 : 1);
		};
		host.addEventListener("keydown", down);
		return () => host.removeEventListener("keydown", down);
	});
	function changed(next) {
		value(next);
		host.dispatchEvent(new CustomEvent("change", {
			detail: { value: next },
			bubbles: true
		}));
	}
	var $$exports = {
		nudge,
		get value() {
			return value();
		},
		set value($$value) {
			value($$value);
			flushSync();
		},
		get min() {
			return min();
		},
		set min($$value) {
			min($$value);
			flushSync();
		},
		get max() {
			return max();
		},
		set max($$value) {
			max($$value);
			flushSync();
		},
		get step() {
			return step();
		},
		set step($$value) {
			step($$value);
			flushSync();
		},
		get ticks() {
			return ticks();
		},
		set ticks($$value) {
			ticks($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
			flushSync();
		},
		get disabled() {
			return disabled();
		},
		set disabled($$value) {
			disabled($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		}
	};
	bind_this(Slider($$anchor, {
		get value() {
			return value();
		},
		get min() {
			return min();
		},
		get max() {
			return max();
		},
		get step() {
			return step();
		},
		get ticks() {
			return ticks();
		},
		get selected() {
			return selected();
		},
		get disabled() {
			return disabled();
		},
		get label() {
			return label();
		},
		onchange: changed
	}), ($$value) => inner = $$value, () => inner);
	return pop($$exports);
}
customElements.define("ls-slider", create_custom_element(Slider_ce, {
	value: {
		reflect: true,
		type: "Number"
	},
	min: { type: "Number" },
	max: { type: "Number" },
	step: { type: "Number" },
	ticks: { type: "Number" },
	selected: { type: "Boolean" },
	disabled: { type: "Boolean" },
	label: { type: "String" }
}, [], ["nudge"], void 0, early));
// ../ui/src/icons.js
var ring = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}Z`;
var dot = (cx, cy, r = 1.2) => ({
	d: ring(cx, cy, r),
	fill: true
});
var icons = {
	lodestar: ["M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7Z"],
	marker: ["M12 3.5L18 12L12 20.5L6 12Z", {
		d: ring(12, 12, 3.2),
		alt: true
	}],
	markerDone: [{
		d: "M12 3.5L18 12L12 20.5L6 12Z",
		fill: true
	}, {
		d: ring(12, 12, 3.6),
		fill: true,
		alt: true
	}],
	journal: [
		"M5 4H17A2 2 0 0 1 19 6V20H7A2 2 0 0 1 5 18Z",
		"M5 18A2 2 0 0 1 7 16H19",
		"M9 8.5H15"
	],
	stats: [
		"M4 20H20",
		"M7 20V12",
		"M12 20V5",
		"M17 20V9"
	],
	system: [
		ring(12, 12, 3),
		ring(12, 12, 6.5),
		"M12 2.5V5.5M12 18.5V21.5M2.5 12H5.5M18.5 12H21.5M5.3 5.3L7.4 7.4M16.6 16.6L18.7 18.7M18.7 5.3L16.6 7.4M7.4 16.6L5.3 18.7"
	],
	items: [
		"M8 8C5 11 4 14 4 17A3 3 0 0 0 7 20H17A3 3 0 0 0 20 17C20 14 19 11 16 8Z",
		"M8 8L9.5 4H14.5L16 8",
		"M8 8H16"
	],
	magic: ["M12 2.5V8M12 16V21.5M2.5 12H8M16 12H21.5M5.3 5.3L8.8 8.8M15.2 15.2L18.7 18.7M18.7 5.3L15.2 8.8M8.8 15.2L5.3 18.7"],
	map: ["M3 6L9 4L15 6L21 4V18L15 20L9 18L3 20Z", "M9 4V18M15 6V20"],
	skills: [
		"M5 17L10 8.5L16.5 11.5L19.5 4.5",
		dot(5, 17, 1.5),
		dot(10, 8.5, 1.5),
		dot(16.5, 11.5, 1.5),
		dot(19.5, 4.5, 1.5)
	],
	person: [ring(12, 8, 3.5), "M5 20.5C5 16.5 8 14.5 12 14.5C16 14.5 19 16.5 19 20.5"],
	weapon: [
		"M20.5 3.5V6.5L10 17L7 14L17.5 3.5Z",
		"M5 12L12 19",
		"M8.5 15.5L4 20"
	],
	armor: ["M12 3L19 5.5V11C19 15.5 16 19 12 21C8 19 5 15.5 5 11V5.5Z", "M12 7V17"],
	potion: [
		"M9.5 3H14.5",
		"M10.5 3V8L6 16.5A3 3 0 0 0 8.7 21H15.3A3 3 0 0 0 18 16.5L13.5 8V3",
		"M7.6 14H16.4"
	],
	food: ["M4 11H20A8 8 0 0 1 4 11Z", "M9 8C9 6.5 10.5 6.5 10.5 5M13.5 8C13.5 6.5 15 6.5 15 5"],
	ingredient: ["M5 19C5 10 10 5 19 5C19 14 14 19 5 19Z", "M5 19L13 11"],
	book: ["M12 6C10 4.5 7 4.5 4 5V18C7 17.5 10 17.5 12 19C14 17.5 17 17.5 20 18V5C17 4.5 14 4.5 12 6Z", "M12 6V19"],
	key: [ring(8, 12, 3.5), "M11.5 12H20M17 12V15.5M20 12V16"],
	gem: [
		"M7 4H17L21 9L12 20L3 9Z",
		"M3 9H21",
		"M9.5 9L12 20L14.5 9"
	],
	ammo: [
		"M5.5 18.5L19 5",
		"M13 5H19V11",
		"M8.5 12.5L4 17V20H7L11.5 15.5"
	],
	gold: [ring(12, 12, 8), "M12 8L15 12L12 16L9 12Z"],
	weight: ["M9 8.5H15L18.5 19.5H5.5Z", "M10 8.5A2 2 0 1 1 14 8.5"],
	health: ["M12 20C6 15.5 3.5 12.5 3.5 9A4.25 4.25 0 0 1 12 7.5A4.25 4.25 0 0 1 20.5 9C20.5 12.5 18 15.5 12 20Z"],
	magicka: ["M12 3.5C9 8 6.5 11 6.5 14.5A5.5 5.5 0 0 0 17.5 14.5C17.5 11 15 8 12 3.5Z"],
	stamina: ["M13.5 3L6 13.5H11.5L10.5 21L18 10.5H12.5Z"],
	favorite: ["M12 3.5L14.6 9.2L20.8 9.9L16.2 14.1L17.5 20.2L12 17.1L6.5 20.2L7.8 14.1L3.2 9.9L9.4 9.2Z"],
	starFilled: [{
		d: "M12 3.5L14.6 9.2L20.8 9.9L16.2 14.1L17.5 20.2L12 17.1L6.5 20.2L7.8 14.1L3.2 9.9L9.4 9.2Z",
		fill: true
	}],
	check: ["M5 12.5L10 17.5L19 7"],
	close: ["M6 6L18 18M18 6L6 18"],
	plus: ["M12 5V19M5 12H19"],
	minus: ["M5 12H19"],
	better: ["M12 19V6", "M6.5 11.5L12 6L17.5 11.5"],
	worse: ["M12 5V18", "M6.5 12.5L12 18L17.5 12.5"],
	lock: [
		"M6 11H18V20H6Z",
		"M8.5 11V8A3.5 3.5 0 0 1 15.5 8V11",
		"M12 14.5V17"
	],
	unlock: [
		"M6 11H18V20H6Z",
		"M8.5 11V8A3.5 3.5 0 0 1 15.3 6.8",
		"M12 14.5V17"
	],
	refresh: ["M19.5 12A7.5 7.5 0 1 1 17.3 6.7", "M19.5 4.5V8.5H15.5"],
	folder: ["M3.5 6.5H9.5L11.5 8.5H20.5V18.5H3.5Z"],
	drive: [
		"M4 13.5H20V19H4Z",
		"M5.5 13.5L7.5 6H16.5L18.5 13.5",
		dot(16.5, 16.25, 1)
	],
	image: [
		"M4 5.5H20V18.5H4Z",
		dot(9, 9.5, 1.4),
		"M4.5 16.5L9.5 12L13 15L16 12.5L19.5 16.5"
	],
	eye: ["M2.5 12C5.5 7.5 8.5 6 12 6C15.5 6 18.5 7.5 21.5 12C18.5 16.5 15.5 18 12 18C8.5 18 5.5 16.5 2.5 12Z", ring(12, 12, 2.5)],
	info: [
		ring(12, 12, 8.5),
		"M12 11V16.5",
		dot(12, 7.8, 1)
	],
	warning: [
		"M12 4L21 19.5H3Z",
		"M12 10V14.5",
		dot(12, 17, 1)
	],
	time: [
		"M7 3H17M7 21H17",
		"M8 3V6.5L12 12L8 17.5V21",
		"M16 3V6.5L12 12L16 17.5V21"
	],
	moon: ["M19.5 14.5A8 8 0 1 1 9.5 4.5A6.5 6.5 0 0 0 19.5 14.5Z"],
	save: [
		"M12 4V14.5",
		"M7.5 10L12 14.5L16.5 10",
		"M5 17V20H19V17"
	],
	load: [
		"M12 15V4.5",
		"M7.5 9L12 4.5L16.5 9",
		"M5 17V20H19V17"
	],
	quit: [
		"M10 4H5V20H10",
		"M9.5 12H20",
		"M16 8L20 12L16 16"
	],
	gamepad: [
		"M7 8H17A4 4 0 0 1 21 12V15A2.5 2.5 0 0 1 16.3 16.2L15.5 15H8.5L7.7 16.2A2.5 2.5 0 0 1 3 15V12A4 4 0 0 1 7 8Z",
		"M8 10.2V13.2M6.5 11.7H9.5",
		dot(15.3, 10.8, .9),
		dot(17.3, 12.8, .9)
	],
	keyboard: ["M3 7H21V17H3Z", "M6 10.5H7M9.5 10.5H10.5M13 10.5H14M16.5 10.5H18M7.5 13.8H16.5"],
	audio: [
		"M4 10H7.5L12 6V18L7.5 14H4Z",
		"M15 9.5A4 4 0 0 1 15 14.5",
		"M17.5 7A7.5 7.5 0 0 1 17.5 17"
	],
	display: ["M3 5H21V16H3Z", "M9 20H15M12 16V20"],
	gameplay: ["M6 3V21", "M6 4H18L15 8.5L18 13H6"],
	search: [ring(10.5, 10.5, 6), "M15 15L20.5 20.5"],
	sort: ["M5 7H19M5 12H15M5 17H11"],
	filter: ["M4 5H20L14 12.5V19L10 17V12.5Z"],
	left: ["M14.5 6L8.5 12L14.5 18"],
	right: ["M9.5 6L15.5 12L9.5 18"],
	up: ["M6 14.5L12 8.5L18 14.5"],
	down: ["M6 9.5L12 15.5L18 9.5"],
	dpad: ["M9 3.5H15V9H20.5V15H15V20.5H9V15H3.5V9H9Z"],
	stick: [ring(12, 12, 8.5), ring(12, 12, 3.5)]
};
// ../ui/src/components/Icon.svelte
var root$35 = /* @__PURE__ */ from_svg(`<path></path>`);
var root_1$22 = /* @__PURE__ */ from_svg(`<svg class="icon svelte-i9kpu" viewBox="0 0 24 24" aria-hidden="true"></svg>`);
function Icon($$anchor, $$props) {
	push($$props, true);
	let size = prop($$props, "size", 3, 24);
	const paths = /* @__PURE__ */ user_derived(() => icons[$$props.name] ?? []);
	const forms = /* @__PURE__ */ user_derived(() => get(paths).some((path) => path.alt));
	const weight = /* @__PURE__ */ user_derived(() => Math.min(1.9, 36 / size()));
	var svg = root_1$22();
	let styles;
	each(svg, 21, () => get(paths), index, ($$anchor, path) => {
		var fragment = comment();
		var node = first_child(fragment);
		var consequent = ($$anchor) => {
			var path_1 = root$35();
			let classes;
			template_effect(() => {
				set_attribute(path_1, "d", get(path));
				classes = set_class(path_1, 0, "", null, classes, { main: get(forms) });
			});
			append($$anchor, path_1);
		};
		var alternate = ($$anchor) => {
			var path_2 = root$35();
			let classes_1;
			template_effect(() => {
				set_attribute(path_2, "d", get(path).d);
				classes_1 = set_class(path_2, 0, "svelte-i9kpu", null, classes_1, {
					solid: get(path).fill,
					main: get(forms) && !get(path).alt,
					alt: get(path).alt
				});
			});
			append($$anchor, path_2);
		};
		if_block(node, ($$render) => {
			if (typeof get(path) === "string") $$render(consequent);
			else $$render(alternate, -1);
		});
		append($$anchor, fragment);
	});
	reset(svg);
	template_effect(() => {
		set_attribute(svg, "stroke-width", get(weight));
		styles = set_style(svg, "", styles, {
			width: `calc(var(--u) * ${size() ?? ""})`,
			height: `calc(var(--u) * ${size() ?? ""})`
		});
	});
	append($$anchor, svg);
	pop();
}
// ../ui/src/art.js
var stones = {
	"hub-skills": "sapphire",
	"hub-magic": "amethyst",
	"hub-map": "amber",
	"help": "amber",
	"save-broken": "ruby",
	"display": "moonstone",
	"quest-main": "amber",
	"quest-college": "sapphire",
	"quest-thieves": "emerald",
	"quest-brotherhood": "onyx",
	"quest-daedric": "onyx",
	"quest-civil-war": "ruby",
	"quest-dawnguard": "amber",
	"objective-done": "emerald",
	"objective-failed": "ruby",
	"stat-combat": "ruby",
	"stat-magic": "sapphire",
	"stat-crafting": "amber",
	"stat-crime": "onyx",
	"cat-favorites": "amber",
	"cat-weapons": "ruby",
	"cat-potions": "ruby",
	"cat-scrolls": "sapphire",
	"cat-food": "amber",
	"cat-ingredients": "emerald",
	"cat-magic": "amethyst",
	"cat-shouts": "sapphire",
	"cat-powers": "amber",
	"gold": "amber",
	"soul-gem": "amethyst",
	"gem": "ruby",
	"torch": "amber",
	"note": "ruby",
	"spell-tome": "sapphire",
	"poison": "emerald",
	"potion-health": "ruby",
	"potion-magicka": "sapphire",
	"potion-stamina": "emerald",
	"food-meat": "amber",
	"drink": "amber",
	"dragon-bone": "moonstone",
	"staff": "sapphire",
	"robe": "sapphire",
	"light-armor-piece": "emerald",
	"health": "ruby",
	"magicka": "sapphire",
	"stamina": "emerald",
	"value": "amber",
	"damage": "ruby",
	"level": "amber",
	"skill-one-handed": "ruby",
	"skill-two-handed": "ruby",
	"skill-archery": "ruby",
	"skill-block": "ruby",
	"skill-smithing": "ruby",
	"skill-heavy-armor": "ruby",
	"skill-light-armor": "emerald",
	"skill-sneak": "emerald",
	"skill-lockpicking": "emerald",
	"skill-pickpocket": "emerald",
	"skill-speech": "emerald",
	"skill-alchemy": "emerald",
	"skill-conjuration": "amethyst",
	"skill-destruction": "ruby",
	"skill-illusion": "moonstone",
	"skill-restoration": "amber",
	"skill-enchanting": "sapphire",
	"stone-warrior": "ruby",
	"stone-mage": "sapphire",
	"stone-thief": "emerald",
	"perk": "amber",
	"fire": "ruby",
	"frost": "moonstone",
	"shock": "amethyst",
	"disease": "emerald",
	"blessing": "amber",
	"buff": "emerald",
	"debuff": "ruby",
	"vampire": "ruby",
	"werewolf": "moonstone",
	"well-rested": "moonstone",
	"ward": "sapphire",
	"summon": "amethyst",
	"heal": "amber",
	"forge": "ruby",
	"smelter": "amber",
	"cooking-pot": "amber",
	"alchemy-lab": "emerald",
	"enchanter": "sapphire",
	"disenchant": "sapphire",
	"enchantment": "sapphire",
	"map-farm": "amber",
	"map-inn": "amber",
	"map-dwarven": "amber",
	"map-shrine": "amber",
	"map-dragon-lair": "ruby",
	"map-pass": "moonstone",
	"map-grove": "emerald",
	"map-lighthouse": "amber",
	"map-daedric-shrine": "amber",
	"map-temple": "amber",
	"map-high-hrothgar": "moonstone",
	"map-military-camp": "ruby",
	"map-custom": "ruby",
	"map-wheat-mill": "amber",
	"map-smelter": "amber",
	"map-imperial-camp": "ruby",
	"map-stormcloak-camp": "sapphire",
	"map-imperial-tower": "ruby",
	"map-clearing": "emerald",
	"map-altar": "amber",
	"map-miraak-temple": "onyx",
	"map-telvanni-tower": "amethyst",
	"map-sea-route": "sapphire",
	"map-castle-karstaag": "moonstone",
	"map-city-whiterun": "amber",
	"map-city-windhelm": "moonstone",
	"map-city-solitude": "sapphire",
	"map-city-markarth": "amber",
	"map-city-riften": "amber",
	"map-city-winterhold": "sapphire",
	"map-city-morthal": "emerald",
	"map-city-falkreath": "emerald",
	"map-city-dawnstar": "moonstone",
	"map-palace-whiterun": "amber",
	"map-palace-windhelm": "moonstone",
	"map-palace-solitude": "sapphire",
	"map-palace-markarth": "amber",
	"map-palace-riften": "amber",
	"map-palace-winterhold": "moonstone",
	"map-palace-morthal": "moonstone",
	"map-palace-falkreath": "emerald",
	"map-palace-dawnstar": "moonstone",
	"favorite": "amber",
	"stolen": "ruby",
	"enchanted": "sapphire",
	"poisoned": "emerald",
	"new": "amber",
	"best": "amber",
	"persuade": "emerald",
	"intimidate": "ruby",
	"bribe": "amber",
	"barter": "amber",
	"corpse": "moonstone",
	"merchant": "amber",
	"pocket": "emerald",
	"sleep": "moonstone",
	"wait": "amber",
	"sun": "amber",
	"moons": "moonstone",
	"info": "amber",
	"warning": "ruby",
	"quest-completed": "emerald",
	"quest-failed": "ruby",
	"skill-up": "amber",
	"level-up": "amber",
	"word-of-power": "sapphire",
	"dragon-soul": "amber",
	"bounty": "ruby",
	"guard": "ruby",
	"child": "amber",
	"race-imperial": "ruby",
	"race-breton": "sapphire",
	"race-redguard": "amber",
	"race-high-elf": "amber",
	"race-wood-elf": "emerald",
	"race-dark-elf": "ruby",
	"race-orc": "emerald",
	"race-khajiit": "amber",
	"race-argonian": "emerald",
	"empty-magic": "sapphire",
	"empty-favorites": "amber",
	"compass-n": "amber",
	"armor-heavy": "ruby",
	"armor-light": "emerald",
	"armor-heavy-head": "ruby",
	"armor-heavy-hands": "ruby",
	"armor-heavy-body": "ruby",
	"armor-heavy-feet": "ruby",
	"armor-heavy-shoulders": "ruby",
	"armor-heavy-misc": "ruby",
	"armor-light-head": "emerald",
	"armor-light-hands": "emerald",
	"armor-light-body": "emerald",
	"armor-light-feet": "emerald",
	"armor-light-shoulders": "emerald",
	"armor-light-misc": "emerald"
};
// ../ui/src/components/Art.svelte
var root$34 = /* @__PURE__ */ from_html(`<span></span>`);
var root_1$21 = /* @__PURE__ */ from_html(`<span><!> <img class="image svelte-1qlh1t8" alt="" draggable="false"/></span>`);
function Art($$anchor, $$props) {
	push($$props, true);
	let size = prop($$props, "size", 3, 32), dim = prop($$props, "dim", 3, false), glow = prop($$props, "glow", 3, false), lit = prop($$props, "lit", 3, false);
	var span = root_1$21();
	let classes;
	let styles;
	var node = child(span);
	var consequent = ($$anchor) => {
		var span_1 = root$34();
		template_effect(() => set_class(span_1, 1, `glow ${stones[$$props.name] ?? "turquoise" ?? ""}`, "svelte-1qlh1t8"));
		append($$anchor, span_1);
	};
	if_block(node, ($$render) => {
		if (glow()) $$render(consequent);
	});
	var img = sibling(node, 2);
	reset(span);
	template_effect(($0) => {
		classes = set_class(span, 1, "art svelte-1qlh1t8", null, classes, {
			dim: dim(),
			lit: lit()
		});
		styles = set_style(span, "", styles, {
			width: `calc(var(--u) * ${size() ?? ""})`,
			height: `calc(var(--u) * ${size() ?? ""})`
		});
		set_attribute(img, "src", `${$0 ?? ""}icons/${$$props.name ?? ""}.png`);
	}, [() => artBase()]);
	append($$anchor, span);
	pop();
}
// ../ui/src/filter.svelte.js
var filters = /* @__PURE__ */ new Set();
var bound = /* @__PURE__ */ state(proxy(/* @__PURE__ */ new Set()));
var listening = false;
var fold = (text) => String(text ?? "").toLowerCase();
function marks(text, words) {
	const each = fold(words).split(/\s+/).filter(Boolean);
	if (!each.length) return [];
	const hay = fold(text);
	const found = [];
	for (const word of each) {
		const at = hay.indexOf(word);
		if (at < 0) return null;
		found.push([at, at + word.length]);
	}
	found.sort((a, b) => a[0] - b[0]);
	const merged = [found[0]];
	for (const part of found.slice(1)) {
		const last = merged[merged.length - 1];
		if (part[0] <= last[1]) last[1] = Math.max(last[1], part[1]);
		else merged.push(part);
	}
	return merged;
}
function filterKey() {
	return get(bound).has("Space") ? "Slash" : "Space";
}
var filterKeyLabel = () => filterKey() === "Space" ? "Space" : "/";
var MOST = 40;
var Filter$1 = class {
	#text = /* @__PURE__ */ state("");
	get text() {
		return get(this.#text);
	}
	set text(value) {
		set(this.#text, value, true);
	}
	#typing = /* @__PURE__ */ state(false);
	get typing() {
		return get(this.#typing);
	}
	set typing(value) {
		set(this.#typing, value, true);
	}
	#armed;
	#onchange;
	#remember;
	constructor({ armed = () => true, onchange, remember = false, text = "" } = {}) {
		this.#armed = armed;
		this.#onchange = onchange;
		this.#remember = !!remember;
		this.text = String(text ?? "").slice(0, MOST);
		filters.add(this);
		listen();
		user_effect(() => {
			this.armed;
			this.active;
			sync();
		});
		user_effect(() => () => {
			filters.delete(this);
			sync();
		});
	}
	get active() {
		return this.typing || this.text.trim() !== "";
	}
	get armed() {
		return !!this.#armed();
	}
	test(name) {
		return !this.text.trim() || marks(name, this.text) !== null;
	}
	start() {
		if (this.typing || !this.armed) return;
		this.typing = true;
		sync();
	}
	stop() {
		if (!this.typing) return;
		this.typing = false;
		sync();
	}
	set(text) {
		text = text.slice(0, MOST);
		if (text === this.text) return;
		this.text = text;
		this.#onchange?.();
		sync();
	}
	clear() {
		const was = this.active;
		this.typing = false;
		this.set("");
		sync();
		return was;
	}
	load(text) {
		this.typing = false;
		this.text = String(text ?? "").slice(0, MOST);
		sync();
	}
	reset() {
		this.typing = false;
		if (!this.#remember) this.text = "";
	}
	hints() {
		return [{
			keys: ["Enter"],
			pad: [],
			label: "Done",
			onpick: () => this.stop()
		}, {
			action: "back",
			keys: ["Esc"],
			label: "Clear",
			onpick: () => this.clear()
		}];
	}
	clearHint() {
		return {
			action: "back",
			keys: ["Esc"],
			label: "Clear filter",
			onpick: () => this.clear()
		};
	}
};
var armedOne = () => [...filters].find((filter) => filter.armed);
function sync() {
	armedOne()?.active;
}
function resetFilters(keys) {
	if (keys) set(bound, new Set(Object.values(keys).flat()), true);
	for (const filter of filters) filter.reset();
	sync();
}
var named = {
	Space: " ",
	Minus: "-",
	Quote: "'",
	Comma: ",",
	Period: "."
};
function letterOf(event) {
	if (event.ctrlKey || event.altKey || event.metaKey) return "";
	if (typeof event.key === "string" && event.key.length === 1) return event.key;
	const code = event.code ?? "";
	if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
	if (/^(Digit|Numpad)\d$/.test(code)) return code.slice(-1);
	return named[code] ?? "";
}
function onKey(event) {
	if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
	const filter = armedOne();
	if (!filter) return;
	const take = () => {
		event.preventDefault();
		event.stopImmediatePropagation();
	};
	if (!filter.typing) {
		if (event.code === filterKey() && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
			take();
			filter.start();
		}
		return;
	}
	if (event.code === "Enter" || event.code === "NumpadEnter") {
		take();
		filter.stop();
	} else if (event.code === "Backspace") {
		take();
		filter.set(filter.text.slice(0, -1));
	} else {
		const letter = letterOf(event);
		if (!letter) return;
		take();
		if (letter !== " " || filter.text) filter.set(filter.text + letter);
	}
}
function listen() {
	if (listening) return;
	listening = true;
	window.addEventListener("keydown", onKey, true);
}
// ../ui/src/components/Marked.svelte
var root$33 = /* @__PURE__ */ from_html(`<span> </span>`);
function Marked($$anchor, $$props) {
	push($$props, true);
	let text = prop($$props, "text", 3, ""), find = prop($$props, "find", 3, "");
	const parts = /* @__PURE__ */ user_derived(() => {
		const found = find() ? marks(text(), find()) : null;
		if (!found?.length) return [{
			text: text(),
			lit: false
		}];
		const out = [];
		let from = 0;
		for (const [start, end] of found) {
			if (start > from) out.push({
				text: text().slice(from, start),
				lit: false
			});
			out.push({
				text: text().slice(start, end),
				lit: true
			});
			from = end;
		}
		if (from < text().length) out.push({
			text: text().slice(from),
			lit: false
		});
		return out;
	});
	var fragment = comment();
	each(first_child(fragment), 17, () => get(parts), index, ($$anchor, part) => {
		var span = root$33();
		let classes;
		var text_1 = only_child(span, true);
		template_effect(() => {
			classes = set_class(span, 1, "svelte-13pfuur", null, classes, { lit: get(part).lit });
			set_text(text_1, get(part).text);
		});
		append($$anchor, span);
	});
	append($$anchor, fragment);
	pop();
}
// ../ui/src/components/Row.svelte
var root$32 = /* @__PURE__ */ from_html(`<span class="art svelte-8ep21f"><!></span>`);
var root_1$20 = /* @__PURE__ */ from_html(`<span class="icon svelte-8ep21f"><!></span>`);
var root_2$16 = /* @__PURE__ */ from_html(`<span class="read-eye svelte-8ep21f" data-part="read" title="Read" aria-label="Read"><!></span>`);
var root_3$12 = /* @__PURE__ */ from_html(`<span class="badge svelte-8ep21f"><!></span>`);
var root_4$7 = /* @__PURE__ */ from_html(`<span class="note svelte-8ep21f"> </span>`);
var root_5$4 = /* @__PURE__ */ from_html(`<span class="sub svelte-8ep21f" data-part="sub"> </span>`);
var root_6$2 = /* @__PURE__ */ from_html(`<span class="number svelte-8ep21f"> </span><!>`, 1);
var root_7$2 = /* @__PURE__ */ from_html(`<span><!></span>`);
var root_8$1 = /* @__PURE__ */ from_html(`<span class="value svelte-8ep21f" data-part="value"> </span>`);
var root_9 = /* @__PURE__ */ from_html(`<div><span class="mark svelte-8ep21f" data-part="mark"><!></span> <!> <span class="text svelte-8ep21f"><span class="line svelte-8ep21f"><span class="label svelte-8ep21f" data-part="label"><!></span> <!> <!> <!></span> <!></span> <span class="end svelte-8ep21f"><!> <!> <!></span></div>`);
function Row($$anchor, $$props) {
	let mark = prop($$props, "mark", 3, ""), icon = prop($$props, "icon", 3, ""), art = prop($$props, "art", 3, ""), artSize = prop($$props, "artSize", 3, 44), label = prop($$props, "label", 3, ""), find = prop($$props, "find", 3, ""), badges = prop($$props, "badges", 19, () => []), note = prop($$props, "note", 3, ""), sub = prop($$props, "sub", 3, ""), stats = prop($$props, "stats", 19, () => []), value = prop($$props, "value", 3, ""), selected = prop($$props, "selected", 3, false), dim = prop($$props, "dim", 3, false), read = prop($$props, "read", 3, false), equipped = prop($$props, "equipped", 3, false), tone = prop($$props, "tone", 3, "");
	var div = root_9();
	let classes;
	var span = child(div);
	var node = child(span);
	var consequent = ($$anchor) => {
		Icon($$anchor, {
			get name() {
				return mark();
			},
			size: 16
		});
	};
	if_block(node, ($$render) => {
		if (mark()) $$render(consequent);
	});
	reset(span);
	var node_1 = sibling(span, 2);
	var consequent_1 = ($$anchor) => {
		var span_1 = root$32();
		snippet(child(span_1), () => $$props.lead);
		reset(span_1);
		append($$anchor, span_1);
	};
	var consequent_2 = ($$anchor) => {
		var span_2 = root$32();
		Art(child(span_2), {
			get name() {
				return art();
			},
			get size() {
				return artSize();
			},
			glow: true,
			get lit() {
				return selected();
			}
		});
		reset(span_2);
		append($$anchor, span_2);
	};
	var consequent_3 = ($$anchor) => {
		var span_3 = root_1$20();
		Icon(child(span_3), {
			get name() {
				return icon();
			},
			size: 22
		});
		reset(span_3);
		append($$anchor, span_3);
	};
	if_block(node_1, ($$render) => {
		if ($$props.lead) $$render(consequent_1);
		else if (art()) $$render(consequent_2, 1);
		else if (icon()) $$render(consequent_3, 2);
	});
	var span_4 = sibling(node_1, 2);
	var span_5 = child(span_4);
	var span_6 = child(span_5);
	var node_5 = child(span_6);
	var consequent_4 = ($$anchor) => {
		Marked($$anchor, {
			get text() {
				return label();
			},
			get find() {
				return find();
			}
		});
	};
	var alternate = ($$anchor) => {
		var text$1 = text();
		template_effect(() => set_text(text$1, label()));
		append($$anchor, text$1);
	};
	if_block(node_5, ($$render) => {
		if (find()) $$render(consequent_4);
		else $$render(alternate, -1);
	});
	reset(span_6);
	var node_6 = sibling(span_6, 2);
	var consequent_5 = ($$anchor) => {
		var span_7 = root_2$16();
		Icon(child(span_7), {
			name: "eye",
			size: 16
		});
		reset(span_7);
		append($$anchor, span_7);
	};
	if_block(node_6, ($$render) => {
		if (read()) $$render(consequent_5);
	});
	var node_8 = sibling(node_6, 2);
	each(node_8, 17, badges, index, ($$anchor, badge) => {
		var span_8 = root_3$12();
		Art(child(span_8), {
			get name() {
				return get(badge);
			},
			size: 24
		});
		reset(span_8);
		append($$anchor, span_8);
	});
	var node_10 = sibling(node_8, 2);
	var consequent_6 = ($$anchor) => {
		var span_9 = root_4$7();
		var text_1 = only_child(span_9, true);
		template_effect(() => set_text(text_1, note()));
		append($$anchor, span_9);
	};
	if_block(node_10, ($$render) => {
		if (note()) $$render(consequent_6);
	});
	reset(span_5);
	var node_11 = sibling(span_5, 2);
	var consequent_7 = ($$anchor) => {
		var span_10 = root_5$4();
		var text_2 = only_child(span_10, true);
		template_effect(() => set_text(text_2, sub()));
		append($$anchor, span_10);
	};
	if_block(node_11, ($$render) => {
		if (sub()) $$render(consequent_7);
	});
	reset(span_4);
	var span_11 = sibling(span_4, 2);
	var node_12 = child(span_11);
	snippet(node_12, () => $$props.trail ?? noop);
	var node_13 = sibling(node_12, 2);
	each(node_13, 17, stats, index, ($$anchor, stat) => {
		var span_12 = root_7$2();
		var node_14 = child(span_12);
		var consequent_8 = ($$anchor) => {
			var fragment_3 = root_6$2();
			var span_13 = first_child(fragment_3);
			var text_3 = only_child(span_13, true);
			Art(sibling(span_13), {
				get name() {
					return get(stat).art;
				},
				size: 22
			});
			template_effect(() => set_text(text_3, get(stat).value));
			append($$anchor, fragment_3);
		};
		if_block(node_14, ($$render) => {
			if (get(stat).art) $$render(consequent_8);
		});
		reset(span_12);
		template_effect(() => set_class(span_12, 1, `stat ${get(stat).tone ?? "" ?? ""}`, "svelte-8ep21f"));
		append($$anchor, span_12);
	});
	var node_16 = sibling(node_13, 2);
	var consequent_9 = ($$anchor) => {
		var span_14 = root_8$1();
		var text_4 = only_child(span_14, true);
		template_effect(() => set_text(text_4, value()));
		append($$anchor, span_14);
	};
	if_block(node_16, ($$render) => {
		if (value() !== "") $$render(consequent_9);
	});
	reset(span_11);
	reset(div);
	template_effect(() => classes = set_class(div, 1, `row ${tone() ?? ""}`, "svelte-8ep21f", classes, {
		selected: selected(),
		dim: dim(),
		read: read(),
		equipped: equipped()
	}));
	append($$anchor, div);
}
// src/Row.ce.svelte
function Row_ce($$anchor, $$props) {
	push($$props, true);
	let label = prop($$props, "label", 7), sub = prop($$props, "sub", 7), value = prop($$props, "value", 7), icon = prop($$props, "icon", 7), art = prop($$props, "art", 7), artSize = prop($$props, "artSize", 7), mark = prop($$props, "mark", 7), note = prop($$props, "note", 7), selected = prop($$props, "selected", 7), dim = prop($$props, "dim", 7), read = prop($$props, "read", 7), equipped = prop($$props, "equipped", 7), tone = prop($$props, "tone", 7), badges = prop($$props, "badges", 7), stats = prop($$props, "stats", 7), find = prop($$props, "find", 7);
	var $$exports = {
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get sub() {
			return sub();
		},
		set sub($$value) {
			sub($$value);
			flushSync();
		},
		get value() {
			return value();
		},
		set value($$value) {
			value($$value);
			flushSync();
		},
		get icon() {
			return icon();
		},
		set icon($$value) {
			icon($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		},
		get artSize() {
			return artSize();
		},
		set artSize($$value) {
			artSize($$value);
			flushSync();
		},
		get mark() {
			return mark();
		},
		set mark($$value) {
			mark($$value);
			flushSync();
		},
		get note() {
			return note();
		},
		set note($$value) {
			note($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
			flushSync();
		},
		get dim() {
			return dim();
		},
		set dim($$value) {
			dim($$value);
			flushSync();
		},
		get read() {
			return read();
		},
		set read($$value) {
			read($$value);
			flushSync();
		},
		get equipped() {
			return equipped();
		},
		set equipped($$value) {
			equipped($$value);
			flushSync();
		},
		get tone() {
			return tone();
		},
		set tone($$value) {
			tone($$value);
			flushSync();
		},
		get badges() {
			return badges();
		},
		set badges($$value) {
			badges($$value);
			flushSync();
		},
		get stats() {
			return stats();
		},
		set stats($$value) {
			stats($$value);
			flushSync();
		},
		get find() {
			return find();
		},
		set find($$value) {
			find($$value);
			flushSync();
		}
	};
	Row($$anchor, {
		get label() {
			return label();
		},
		get sub() {
			return sub();
		},
		get value() {
			return value();
		},
		get icon() {
			return icon();
		},
		get art() {
			return art();
		},
		get artSize() {
			return artSize();
		},
		get mark() {
			return mark();
		},
		get note() {
			return note();
		},
		get selected() {
			return selected();
		},
		get dim() {
			return dim();
		},
		get read() {
			return read();
		},
		get equipped() {
			return equipped();
		},
		get tone() {
			return tone();
		},
		get badges() {
			return badges();
		},
		get stats() {
			return stats();
		},
		get find() {
			return find();
		}
	});
	return pop($$exports);
}
customElements.define("ls-row", create_custom_element(Row_ce, {
	label: { type: "String" },
	sub: { type: "String" },
	value: { type: "String" },
	icon: { type: "String" },
	art: { type: "String" },
	artSize: {
		attribute: "art-size",
		type: "Number"
	},
	mark: { type: "String" },
	note: { type: "String" },
	selected: { type: "Boolean" },
	dim: { type: "Boolean" },
	read: { type: "Boolean" },
	equipped: { type: "Boolean" },
	tone: { type: "String" },
	badges: { type: "Array" },
	stats: { type: "Array" },
	find: { type: "String" }
}, [], [], void 0, early));
// ../ui/src/components/Panel.svelte
var root$31 = /* @__PURE__ */ from_html(`<span class="art svelte-7gooj9"><!></span>`);
var root_1$19 = /* @__PURE__ */ from_html(`<div class="kicker svelte-7gooj9"> </div>`);
var root_2$15 = /* @__PURE__ */ from_html(`<h2 class="svelte-7gooj9"> </h2>`);
var root_3$11 = /* @__PURE__ */ from_html(`<div class="aside svelte-7gooj9"><!></div>`);
var root_4$6 = /* @__PURE__ */ from_html(`<span class="pip svelte-7gooj9"></span>`);
var root_5$3 = /* @__PURE__ */ from_html(`<header data-part="head"><!> <div class="heading svelte-7gooj9"><!> <!></div> <!></header> <div class="under svelte-7gooj9"><!></div>`, 1);
var root_6$1 = /* @__PURE__ */ from_html(`<img class="corner svelte-7gooj9" data-part="corner" alt="" draggable="false"/> <img class="corner far svelte-7gooj9" data-part="corner" alt="" draggable="false"/> <span class="trim-crown svelte-7gooj9" data-part="crown"></span> <span class="trim-foot svelte-7gooj9" data-part="foot"></span>`, 1);
var root_7$1 = /* @__PURE__ */ from_html(`<section data-part="frame"><!> <div data-part="body"><!></div> <!></section>`);
function Panel($$anchor, $$props) {
	push($$props, true);
	let title = prop($$props, "title", 3, ""), kicker = prop($$props, "kicker", 3, ""), art = prop($$props, "art", 3, ""), tone = prop($$props, "tone", 3, "plate"), lift = prop($$props, "lift", 3, true), flush = prop($$props, "flush", 3, false);
	const stone = /* @__PURE__ */ user_derived(() => art() ? stones[art()] ?? "turquoise" : "");
	var section = root_7$1();
	let classes;
	var node = child(section);
	var consequent_5 = ($$anchor) => {
		var fragment = root_5$3();
		var header = first_child(fragment);
		let classes_1;
		var node_1 = child(header);
		var consequent = ($$anchor) => {
			var span = root$31();
			Art(child(span), {
				get name() {
					return art();
				},
				size: 60,
				glow: true
			});
			reset(span);
			append($$anchor, span);
		};
		if_block(node_1, ($$render) => {
			if (art()) $$render(consequent);
		});
		var div = sibling(node_1, 2);
		var node_3 = child(div);
		var consequent_1 = ($$anchor) => {
			var div_1 = root_1$19();
			var text = only_child(div_1, true);
			template_effect(() => set_text(text, kicker()));
			append($$anchor, div_1);
		};
		if_block(node_3, ($$render) => {
			if (kicker()) $$render(consequent_1);
		});
		var node_4 = sibling(node_3, 2);
		var consequent_2 = ($$anchor) => {
			var h2 = root_2$15();
			var text_1 = only_child(h2, true);
			template_effect(() => set_text(text_1, title()));
			append($$anchor, h2);
		};
		if_block(node_4, ($$render) => {
			if (title()) $$render(consequent_2);
		});
		reset(div);
		var node_5 = sibling(div, 2);
		var consequent_3 = ($$anchor) => {
			var div_2 = root_3$11();
			snippet(child(div_2), () => $$props.aside);
			reset(div_2);
			append($$anchor, div_2);
		};
		if_block(node_5, ($$render) => {
			if ($$props.aside) $$render(consequent_3);
		});
		reset(header);
		var div_3 = sibling(header, 2);
		var node_7 = child(div_3);
		var consequent_4 = ($$anchor) => {
			append($$anchor, root_4$6());
		};
		if_block(node_7, ($$render) => {
			if (art()) $$render(consequent_4);
		});
		reset(div_3);
		template_effect(() => classes_1 = set_class(header, 1, "svelte-7gooj9", null, classes_1, { lit: art() }));
		append($$anchor, fragment);
	};
	if_block(node, ($$render) => {
		if (title() || kicker() || $$props.aside) $$render(consequent_5);
	});
	var div_4 = sibling(node, 2);
	let classes_2;
	snippet(child(div_4), () => $$props.children ?? noop);
	reset(div_4);
	var node_9 = sibling(div_4, 2);
	var consequent_6 = ($$anchor) => {
		var fragment_1 = root_6$1();
		var img = first_child(fragment_1);
		var img_1 = sibling(img, 2);
		next(4);
		template_effect(($0, $1) => {
			set_attribute(img, "src", `${$0 ?? ""}icons/corner.png`);
			set_attribute(img_1, "src", `${$1 ?? ""}icons/corner.png`);
		}, [() => artBase(), () => artBase()]);
		append($$anchor, fragment_1);
	};
	if_block(node_9, ($$render) => {
		if (tone() !== "bare") $$render(consequent_6);
	});
	reset(section);
	template_effect(() => {
		classes = set_class(section, 1, `panel ${tone() ?? ""} ${get(stone) ?? ""}`, "svelte-7gooj9", classes, { lift: lift() && tone() !== "bare" });
		classes_2 = set_class(div_4, 1, "body svelte-7gooj9", null, classes_2, { flush: flush() });
	});
	append($$anchor, section);
	pop();
}
// src/content.js
var boxes = /* @__PURE__ */ new WeakMap();
function boxOf(host) {
	let box = boxes.get(host);
	if (!box) {
		box = document.createElement("div");
		box.className = "ls-content";
		box.dataset.part = "content";
		boxes.set(host, box);
	}
	return box;
}
function isSvelteAnchor(host, node) {
	return node === host.lastChild && node.nodeType === Node.TEXT_NODE && node.data === "";
}
function takeContent(host) {
	const nodes = [...host.childNodes].filter((node) => !isSvelteAnchor(host, node));
	boxOf(host).prepend(...nodes);
	return nodes;
}
function placeContent(host, body) {
	const box = boxOf(host);
	if (!body || body === box) return;
	body.append(...box.childNodes);
	boxes.set(host, body);
}
function holder(Element) {
	return class extends early(Element) {
		get body() {
			return boxOf(this);
		}
	};
}
// src/flag.js
function flag(value) {
	if (value === void 0 || value === null) return void 0;
	return value !== false && value !== "false";
}
// src/Panel.ce.svelte
var root$30 = /* @__PURE__ */ from_html(`<div class="ls-content ls-panel-content" data-part="content"></div>`);
function Panel_ce($$anchor, $$props) {
	push($$props, true);
	let heading = prop($$props, "heading", 7), kicker = prop($$props, "kicker", 7), art = prop($$props, "art", 7), tone = prop($$props, "tone", 7), lift = prop($$props, "lift", 7), flush = prop($$props, "flush", 7);
	const host = $$props.$$host;
	takeContent(host);
	let body = /* @__PURE__ */ state(void 0);
	user_effect(() => placeContent(host, get(body)));
	var $$exports = {
		get heading() {
			return heading();
		},
		set heading($$value) {
			heading($$value);
			flushSync();
		},
		get kicker() {
			return kicker();
		},
		set kicker($$value) {
			kicker($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		},
		get tone() {
			return tone();
		},
		set tone($$value) {
			tone($$value);
			flushSync();
		},
		get lift() {
			return lift();
		},
		set lift($$value) {
			lift($$value);
			flushSync();
		},
		get flush() {
			return flush();
		},
		set flush($$value) {
			flush($$value);
			flushSync();
		}
	};
	{
		let $0 = /* @__PURE__ */ user_derived(() => flag(lift()));
		Panel($$anchor, {
			get title() {
				return heading();
			},
			get kicker() {
				return kicker();
			},
			get art() {
				return art();
			},
			get tone() {
				return tone();
			},
			get lift() {
				return get($0);
			},
			get flush() {
				return flush();
			},
			children: ($$anchor, $$slotProps) => {
				var div = root$30();
				bind_this(div, ($$value) => set(body, $$value), () => get(body));
				append($$anchor, div);
			},
			$$slots: { default: true }
		});
	}
	return pop($$exports);
}
customElements.define("ls-panel", create_custom_element(Panel_ce, {
	heading: { type: "String" },
	kicker: { type: "String" },
	art: { type: "String" },
	tone: { type: "String" },
	lift: { type: "String" },
	flush: { type: "Boolean" }
}, [], [], void 0, holder));
// ../ui/src/components/Button.svelte
var root$29 = /* @__PURE__ */ from_html(`<span class="art svelte-s2w1sj"><!></span>`);
var root_1$18 = /* @__PURE__ */ from_html(`<span class="icon svelte-s2w1sj"><!></span>`);
var root_2$14 = /* @__PURE__ */ from_html(`<button data-part="frame"><span class="lit svelte-s2w1sj"></span> <span class="edge svelte-s2w1sj"></span> <span class="sheen svelte-s2w1sj"><span class="svelte-s2w1sj"></span></span> <span class="pin svelte-s2w1sj"></span> <span class="pin far svelte-s2w1sj"></span> <!> <span class="label svelte-s2w1sj" data-part="label"> </span></button>`);
function Button($$anchor, $$props) {
	let label = prop($$props, "label", 3, ""), icon = prop($$props, "icon", 3, ""), art = prop($$props, "art", 3, ""), kind = prop($$props, "kind", 3, "action"), selected = prop($$props, "selected", 3, false), disabled = prop($$props, "disabled", 3, false), show = prop($$props, "show", 3, "");
	var button = root_2$14();
	let classes;
	var node = sibling(child(button), 10);
	var consequent = ($$anchor) => {
		var span = root$29();
		Art(child(span), {
			get name() {
				return art();
			},
			size: 30
		});
		reset(span);
		append($$anchor, span);
	};
	var consequent_1 = ($$anchor) => {
		var span_1 = root_1$18();
		Icon(child(span_1), {
			get name() {
				return icon();
			},
			size: 20
		});
		reset(span_1);
		append($$anchor, span_1);
	};
	if_block(node, ($$render) => {
		if (art()) $$render(consequent);
		else if (icon()) $$render(consequent_1, 1);
	});
	var text = only_child(sibling(node, 2), true);
	reset(button);
	template_effect(() => {
		classes = set_class(button, 1, `button ${kind() ?? ""} ${show() ?? ""}`, "svelte-s2w1sj", classes, { selected: selected() });
		button.disabled = disabled();
		set_text(text, label());
	});
	delegated("click", button, function(...$$args) {
		$$props.onpick?.apply(this, $$args);
	});
	event("mouseenter", button, function(...$$args) {
		$$props.onenter?.apply(this, $$args);
	});
	append($$anchor, button);
}
delegate(["click"]);
// ../ui/src/components/Rule.svelte
var root$28 = /* @__PURE__ */ from_html(`<span class="line toward svelte-1sfe4x5"></span> <span class="stud svelte-1sfe4x5"></span> <span class="diamond svelte-1sfe4x5"></span> <span class="stud svelte-1sfe4x5"></span> <span class="line away svelte-1sfe4x5"></span>`, 1);
var root_1$17 = /* @__PURE__ */ from_html(`<span class="line whole svelte-1sfe4x5"></span>`);
var root_2$13 = /* @__PURE__ */ from_html(`<div role="separator"><!></div>`);
function Rule($$anchor, $$props) {
	let mark = prop($$props, "mark", 3, false), soft = prop($$props, "soft", 3, false);
	var div = root_2$13();
	let classes;
	var node = child(div);
	var consequent = ($$anchor) => {
		var fragment = root$28();
		next(8);
		append($$anchor, fragment);
	};
	var alternate = ($$anchor) => {
		append($$anchor, root_1$17());
	};
	if_block(node, ($$render) => {
		if (mark()) $$render(consequent);
		else $$render(alternate, -1);
	});
	reset(div);
	template_effect(() => classes = set_class(div, 1, "rule svelte-1sfe4x5", null, classes, { soft: soft() }));
	append($$anchor, div);
}
// ../ui/src/components/Dialog.svelte
var root$27 = /* @__PURE__ */ from_html(`<div class="dim svelte-l1e14r"></div>`);
var root_1$16 = /* @__PURE__ */ from_html(`<img data-part="corner" alt="" draggable="false"/>`);
var root_2$12 = /* @__PURE__ */ from_html(`<span class="icon medal svelte-l1e14r"><!></span>`);
var root_3$10 = /* @__PURE__ */ from_html(`<span class="icon svelte-l1e14r"><!></span>`);
var root_4$5 = /* @__PURE__ */ from_html(`<div class="kicker svelte-l1e14r"> </div>`);
var root_5$2 = /* @__PURE__ */ from_html(`<h2 class="svelte-l1e14r"> </h2>`);
var root_6 = /* @__PURE__ */ from_html(`<header class="svelte-l1e14r"><!> <!> <!></header> <!>`, 1);
var root_7 = /* @__PURE__ */ from_html(`<div class="actions svelte-l1e14r"></div>`);
var root_8 = /* @__PURE__ */ from_html(`<div><!> <div data-part="frame" role="dialog"><div class="top svelte-l1e14r"></div> <!> <span class="trim-crown svelte-l1e14r" data-part="crown"></span> <span class="trim-foot svelte-l1e14r" data-part="foot"></span> <!> <div class="body svelte-l1e14r" data-part="body"><!></div> <!></div></div>`);
function Dialog($$anchor, $$props) {
	push($$props, true);
	let open = prop($$props, "open", 3, true), title = prop($$props, "title", 3, ""), kicker = prop($$props, "kicker", 3, ""), icon = prop($$props, "icon", 3, ""), art = prop($$props, "art", 3, ""), buttons = prop($$props, "buttons", 19, () => []), selected = prop($$props, "selected", 15, 0), width = prop($$props, "width", 3, 620), inline = prop($$props, "inline", 3, false);
	const stone = /* @__PURE__ */ user_derived(() => art() ? stones[art()] ?? "turquoise" : "");
	let up = /* @__PURE__ */ state(false);
	let leaving = /* @__PURE__ */ state(false);
	user_effect(() => {
		let timer;
		if (open()) {
			set(up, true);
			set(leaving, false);
		} else if (get(up)) {
			set(leaving, true);
			timer = setTimeout(() => {
				set(up, false);
				set(leaving, false);
			}, 180);
		}
		return () => clearTimeout(timer);
	});
	var fragment = comment();
	var node = first_child(fragment);
	var consequent_7 = ($$anchor) => {
		var div = root_8();
		let classes;
		var node_1 = child(div);
		var consequent = ($$anchor) => {
			append($$anchor, root$27());
		};
		if_block(node_1, ($$render) => {
			if (!inline()) $$render(consequent);
		});
		var div_2 = sibling(node_1, 2);
		let classes_1;
		let styles;
		var node_2 = sibling(child(div_2), 2);
		each(node_2, 16, () => [
			"",
			"tr",
			"br",
			"bl"
		], index, ($$anchor, turn) => {
			var img = root_1$16();
			template_effect(($0) => {
				set_class(img, 1, `corner ${turn ?? ""}`, "svelte-l1e14r");
				set_attribute(img, "src", `${$0 ?? ""}icons/corner.png`);
			}, [() => artBase()]);
			append($$anchor, img);
		});
		var node_3 = sibling(node_2, 6);
		var consequent_5 = ($$anchor) => {
			var fragment_1 = root_6();
			var header = first_child(fragment_1);
			var node_4 = child(header);
			var consequent_1 = ($$anchor) => {
				var span = root_2$12();
				Art(child(span), {
					get name() {
						return art();
					},
					size: 104,
					glow: true,
					lit: true
				});
				reset(span);
				append($$anchor, span);
			};
			var consequent_2 = ($$anchor) => {
				var span_1 = root_3$10();
				Icon(child(span_1), {
					get name() {
						return icon();
					},
					size: 30
				});
				reset(span_1);
				append($$anchor, span_1);
			};
			if_block(node_4, ($$render) => {
				if (art()) $$render(consequent_1);
				else if (icon()) $$render(consequent_2, 1);
			});
			var node_7 = sibling(node_4, 2);
			var consequent_3 = ($$anchor) => {
				var div_3 = root_4$5();
				var text = only_child(div_3, true);
				template_effect(() => set_text(text, kicker()));
				append($$anchor, div_3);
			};
			if_block(node_7, ($$render) => {
				if (kicker()) $$render(consequent_3);
			});
			var node_8 = sibling(node_7, 2);
			var consequent_4 = ($$anchor) => {
				var h2 = root_5$2();
				var text_1 = only_child(h2, true);
				template_effect(() => set_text(text_1, title()));
				append($$anchor, h2);
			};
			if_block(node_8, ($$render) => {
				if (title()) $$render(consequent_4);
			});
			reset(header);
			Rule(sibling(header, 2), { mark: true });
			append($$anchor, fragment_1);
		};
		if_block(node_3, ($$render) => {
			if (title() || kicker() || art()) $$render(consequent_5);
		});
		var div_4 = sibling(node_3, 2);
		snippet(child(div_4), () => $$props.children ?? noop);
		reset(div_4);
		var node_11 = sibling(div_4, 2);
		var consequent_6 = ($$anchor) => {
			var div_5 = root_7();
			each(div_5, 21, buttons, index, ($$anchor, button, at) => {
				{
					let $0 = /* @__PURE__ */ user_derived(() => get(button).kind ?? (at === 0 ? "action" : "ghost"));
					let $1 = /* @__PURE__ */ user_derived(() => at === selected());
					Button($$anchor, {
						get label() {
							return get(button).label;
						},
						get icon() {
							return get(button).icon;
						},
						get art() {
							return get(button).art;
						},
						get kind() {
							return get($0);
						},
						get selected() {
							return get($1);
						},
						onenter: () => open() && selected(at),
						onpick: () => open() && $$props.onpick?.(at)
					});
				}
			});
			reset(div_5);
			append($$anchor, div_5);
		};
		if_block(node_11, ($$render) => {
			if (buttons().length) $$render(consequent_6);
		});
		reset(div_2);
		reset(div);
		template_effect(() => {
			classes = set_class(div, 1, "veil svelte-l1e14r", null, classes, {
				inline: inline(),
				leaving: get(leaving)
			});
			classes_1 = set_class(div_2, 1, `dialog ${get(stone) ?? ""}`, "svelte-l1e14r", classes_1, { painted: art() });
			set_attribute(div_2, "aria-label", title());
			styles = set_style(div_2, "", styles, { width: `calc(var(--uf) * ${width() ?? ""})` });
		});
		append($$anchor, div);
	};
	if_block(node, ($$render) => {
		if (get(up)) $$render(consequent_7);
	});
	append($$anchor, fragment);
	pop();
}
// src/Dialog.ce.svelte
var root$26 = /* @__PURE__ */ from_html(`<div class="ls-content" data-part="content"></div>`);
function Dialog_ce($$anchor, $$props) {
	push($$props, true);
	let open = prop($$props, "open", 7), heading = prop($$props, "heading", 7), kicker = prop($$props, "kicker", 7), icon = prop($$props, "icon", 7), art = prop($$props, "art", 7), buttons = prop($$props, "buttons", 7), selected = prop($$props, "selected", 15, 0), width = prop($$props, "width", 7), inline = prop($$props, "inline", 7);
	const host = $$props.$$host;
	takeContent(host);
	let body = /* @__PURE__ */ state(void 0);
	user_effect(() => placeContent(host, get(body)));
	const shown = /* @__PURE__ */ user_derived(() => buttons()?.map((button) => typeof button === "string" ? { label: button } : button));
	let lit = selected();
	user_effect(() => {
		if (selected() === lit) return;
		lit = selected();
		host.dispatchEvent(new CustomEvent("select", {
			detail: { index: selected() },
			bubbles: true
		}));
	});
	user_effect(() => {
		const button = (event) => {
			const found = event.target.closest?.("[role=dialog] button");
			const box = found?.closest("[data-part=content]");
			return found && !(box && host.contains(box)) ? found : null;
		};
		const down = (event) => {
			if (event.key !== "Enter" && event.key !== " " || !button(event)) return;
			event.preventDefault();
			event.stopPropagation();
			if (!event.repeat) button(event).click();
		};
		const up = (event) => {
			if (event.key === " " && button(event)) event.preventDefault();
		};
		host.addEventListener("keydown", down);
		host.addEventListener("keyup", up);
		return () => {
			host.removeEventListener("keydown", down);
			host.removeEventListener("keyup", up);
		};
	});
	function picked(index) {
		host.dispatchEvent(new CustomEvent("pick", {
			detail: {
				index,
				button: buttons()[index]
			},
			bubbles: true
		}));
	}
	var $$exports = {
		get open() {
			return open();
		},
		set open($$value) {
			open($$value);
			flushSync();
		},
		get heading() {
			return heading();
		},
		set heading($$value) {
			heading($$value);
			flushSync();
		},
		get kicker() {
			return kicker();
		},
		set kicker($$value) {
			kicker($$value);
			flushSync();
		},
		get icon() {
			return icon();
		},
		set icon($$value) {
			icon($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		},
		get buttons() {
			return buttons();
		},
		set buttons($$value) {
			buttons($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value = 0) {
			selected($$value);
			flushSync();
		},
		get width() {
			return width();
		},
		set width($$value) {
			width($$value);
			flushSync();
		},
		get inline() {
			return inline();
		},
		set inline($$value) {
			inline($$value);
			flushSync();
		}
	};
	{
		let $0 = /* @__PURE__ */ user_derived(() => flag(open()));
		Dialog($$anchor, {
			get open() {
				return get($0);
			},
			get title() {
				return heading();
			},
			get kicker() {
				return kicker();
			},
			get icon() {
				return icon();
			},
			get art() {
				return art();
			},
			get buttons() {
				return get(shown);
			},
			get width() {
				return width();
			},
			get inline() {
				return inline();
			},
			onpick: picked,
			get selected() {
				return selected();
			},
			set selected($$value) {
				selected($$value);
			},
			children: ($$anchor, $$slotProps) => {
				var div = root$26();
				bind_this(div, ($$value) => set(body, $$value), () => get(body));
				append($$anchor, div);
			},
			$$slots: { default: true }
		});
	}
	return pop($$exports);
}
customElements.define("ls-dialog", create_custom_element(Dialog_ce, {
	open: { type: "String" },
	heading: { type: "String" },
	kicker: { type: "String" },
	icon: { type: "String" },
	art: { type: "String" },
	buttons: { type: "Array" },
	selected: {
		reflect: true,
		type: "Number"
	},
	width: { type: "Number" },
	inline: { type: "Boolean" }
}, [], [], void 0, holder));
// ../ui/src/components/Tooltip.svelte
var root$25 = /* @__PURE__ */ from_html(`<span class="art svelte-nefqam"><!></span>`);
var root_1$15 = /* @__PURE__ */ from_html(`<span class="title svelte-nefqam"> </span>`);
var root_2$11 = /* @__PURE__ */ from_html(`<span><span class="tip svelte-nefqam" role="tooltip"><span class="point svelte-nefqam"></span> <!> <span class="words svelte-nefqam"><!> <span class="text svelte-nefqam"> </span></span></span></span>`);
var root_3$9 = /* @__PURE__ */ from_html(`<span class="anchor svelte-nefqam" role="presentation"><!> <!></span>`);
function Tooltip($$anchor, $$props) {
	let text = prop($$props, "text", 3, ""), title = prop($$props, "title", 3, ""), art = prop($$props, "art", 3, ""), place = prop($$props, "place", 3, "top"), show = prop($$props, "show", 3, false);
	let over = /* @__PURE__ */ state(false);
	var span = root_3$9();
	var node = child(span);
	snippet(node, () => $$props.children ?? noop);
	var node_1 = sibling(node, 2);
	var consequent_2 = ($$anchor) => {
		var span_1 = root_2$11();
		var span_2 = child(span_1);
		var node_2 = sibling(child(span_2), 2);
		var consequent = ($$anchor) => {
			var span_3 = root$25();
			Art(child(span_3), {
				get name() {
					return art();
				},
				size: 44,
				glow: true
			});
			reset(span_3);
			append($$anchor, span_3);
		};
		if_block(node_2, ($$render) => {
			if (art()) $$render(consequent);
		});
		var span_4 = sibling(node_2, 2);
		var node_4 = child(span_4);
		var consequent_1 = ($$anchor) => {
			var span_5 = root_1$15();
			var text_1 = only_child(span_5, true);
			template_effect(() => set_text(text_1, title()));
			append($$anchor, span_5);
		};
		if_block(node_4, ($$render) => {
			if (title()) $$render(consequent_1);
		});
		var text_2 = only_child(sibling(node_4, 2), true);
		reset(span_4);
		reset(span_2);
		reset(span_1);
		template_effect(() => {
			set_class(span_1, 1, `hold ${place() ?? ""}`, "svelte-nefqam");
			set_text(text_2, text());
		});
		append($$anchor, span_1);
	};
	if_block(node_1, ($$render) => {
		if ((show() || get(over)) && (text() || title())) $$render(consequent_2);
	});
	reset(span);
	event("mouseenter", span, () => set(over, true));
	event("mouseleave", span, () => set(over, false));
	append($$anchor, span);
}
// src/Tooltip.ce.svelte
var root$24 = /* @__PURE__ */ from_html(`<div class="ls-content" data-part="content"></div>`);
function Tooltip_ce($$anchor, $$props) {
	push($$props, true);
	let text = prop($$props, "text", 7), heading = prop($$props, "heading", 7), art = prop($$props, "art", 7), place = prop($$props, "place", 7), show = prop($$props, "show", 7);
	const host = $$props.$$host;
	takeContent(host);
	let body = /* @__PURE__ */ state(void 0);
	user_effect(() => placeContent(host, get(body)));
	var $$exports = {
		get text() {
			return text();
		},
		set text($$value) {
			text($$value);
			flushSync();
		},
		get heading() {
			return heading();
		},
		set heading($$value) {
			heading($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		},
		get place() {
			return place();
		},
		set place($$value) {
			place($$value);
			flushSync();
		},
		get show() {
			return show();
		},
		set show($$value) {
			show($$value);
			flushSync();
		}
	};
	Tooltip($$anchor, {
		get text() {
			return text();
		},
		get title() {
			return heading();
		},
		get art() {
			return art();
		},
		get place() {
			return place();
		},
		get show() {
			return show();
		},
		children: ($$anchor, $$slotProps) => {
			var div = root$24();
			bind_this(div, ($$value) => set(body, $$value), () => get(body));
			append($$anchor, div);
		},
		$$slots: { default: true }
	});
	return pop($$exports);
}
customElements.define("ls-tooltip", create_custom_element(Tooltip_ce, {
	text: { type: "String" },
	heading: { type: "String" },
	art: { type: "String" },
	place: { type: "String" },
	show: { type: "Boolean" }
}, [], [], void 0, holder));
// ../../node_modules/@magelight/sdk/dist/mock.js
function installMock(opts = {}) {
	var _a;
	const subs = {};
	const buf = {};
	const sent = [];
	const info = {
		version: "99.0.0-mock",
		versionNumber: 99e4,
		viewId: 1,
		modId: "Mock",
		viewName: "dev",
		capabilities: {
			gpu: 0,
			textureImage: 0,
			clipPathHole: 0,
			pause: 1,
			events: 1,
			clipboard: 1,
			networkDeny: 0,
			sessions: 1,
			manifest: 1,
			http: 0,
			vr: 0,
			hotkeys: 1,
			evaljs: 1,
			pagebridge: 1,
			cutout: 0,
			hibernate: 0,
			inspector: 0,
			ime: 0,
			loopback: 1,
			csp: 0,
			escapeCapture: 0,
			viewOrder: 0,
			scrollStep: 0,
			networkPolicy: 1,
			sound: 0,
			freezeWorld: 0,
			consoleLog: 0,
			loadStagger: 0,
			loadOnShow: 0,
			cursor: 0,
			cursorTint: 0,
			rebuildScale: 0,
			keyboardTheme: 0,
			prepaint: 0,
			mock: 1
		},
		dev: true,
		runtimeUrl: "",
		...opts.info
	};
	const core = {
		send(channel, payload) {
			var _a;
			const a = payload == null ? "" : typeof payload === "string" ? payload : JSON.stringify(payload);
			sent.push({
				channel,
				payload: a
			});
			(_a = opts.onSend) === null || _a === void 0 || _a.call(opts, channel, a);
			log(`→ ${channel}(${a.length > 120 ? a.slice(0, 120) + "…" : a})`);
		},
		on(channel, fn) {
			var _a;
			((_a = subs[channel]) !== null && _a !== void 0 ? _a : subs[channel] = []).push(fn);
			const b = buf[channel];
			if (b) {
				delete buf[channel];
				for (const arg of b) try {
					fn(arg);
				} catch (e) {
					console.error(`[magelight mock] replay for ${channel} threw`, e);
				}
			}
			return () => core.off(channel, fn);
		},
		off(channel, fn) {
			const s = subs[channel];
			if (!s) return;
			const i = s.indexOf(fn);
			if (i >= 0) s.splice(i, 1);
		},
		_dispatch(channel, arg) {
			var _a;
			const s = subs[channel];
			if (!s || !s.length) {
				((_a = buf[channel]) !== null && _a !== void 0 ? _a : buf[channel] = []).push(arg);
				return;
			}
			for (const fn of s) try {
				fn(arg);
			} catch (e) {
				console.error(`[magelight mock] handler for ${channel} threw`, e);
			}
		},
		pending(channel) {
			var _a;
			return ((_a = buf[channel]) !== null && _a !== void 0 ? _a : []).length;
		},
		hostTheme(theme) {
			var _a;
			const a = theme == null ? "" : JSON.stringify(theme);
			sent.push({
				channel: "__hosttheme",
				payload: a
			});
			(_a = opts.onSend) === null || _a === void 0 || _a.call(opts, "__hosttheme", a);
			log(`→ hostTheme(${a.length > 120 ? a.slice(0, 120) + "…" : a})`);
		},
		sound(name) {
			log(`\u266a sound(${name})`);
		}
	};
	window.__MAGELIGHT__ = info;
	window.magelight = core;
	window.__MAGELIGHT_MOCK__ = {
		sent,
		core
	};
	let logEl = null;
	function log(line) {
		var _a;
		if (logEl) {
			const d = document.createElement("div");
			d.textContent = line;
			logEl.prepend(d);
			while (logEl.childElementCount > 40) (_a = logEl.lastElementChild) === null || _a === void 0 || _a.remove();
		}
	}
	if ((_a = opts.panel) !== null && _a !== void 0 ? _a : typeof document !== "undefined") {
		const mount = () => {
			if (!document.body || document.getElementById("__ml_mock")) return;
			const root = document.createElement("div");
			root.id = "__ml_mock";
			root.innerHTML = "<style>#__ml_mock{position:fixed;right:8px;bottom:8px;z-index:2147483000;width:340px;font:12px/1.4 system-ui,sans-serif;background:#1e1e1e;color:#ddd;border:1px solid #555;border-radius:6px;box-shadow:0 4px 18px #0008}#__ml_mock header{padding:6px 10px;background:#2c2c2c;border-radius:6px 6px 0 0;cursor:pointer;display:flex;justify-content:space-between}#__ml_mock .b{padding:8px 10px;display:none}#__ml_mock.open .b{display:block}#__ml_mock input,#__ml_mock textarea{width:100%;box-sizing:border-box;background:#111;color:#eee;border:1px solid #444;border-radius:3px;padding:4px;font:12px monospace;margin:2px 0}#__ml_mock textarea{height:70px}#__ml_mock button{margin-top:4px;padding:4px 10px;background:#3a5;color:#fff;border:0;border-radius:3px;cursor:pointer}#__ml_mock .log{margin-top:8px;max-height:140px;overflow:auto;font:11px monospace;color:#9c9;border-top:1px solid #333;padding-top:4px}</style><header><span>Magelight mock host</span><span>▴</span></header><div class=\"b\"><input placeholder=\"channel (e.g. pageData)\"><textarea placeholder='payload (JSON or text)'></textarea><button>Dispatch to page</button><div class=\"log\"></div></div>";
			document.body.appendChild(root);
			root.querySelector("header").addEventListener("click", () => root.classList.toggle("open"));
			const [chan] = Array.from(root.querySelectorAll("input"));
			const ta = root.querySelector("textarea");
			root.querySelector("button").addEventListener("click", () => {
				if (!chan.value) return;
				core._dispatch(chan.value, ta.value);
				log(`← ${chan.value}(${ta.value.length} chars)`);
			});
			logEl = root.querySelector(".log");
		};
		if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
		else mount();
	}
	return core;
}
// ../../node_modules/@magelight/sdk/dist/bridge.js
var core;
/**
* The page core: the host's `window.magelight` in the game, a mock in a
* plain browser (set `window.__MAGELIGHT_NO_MOCK__ = true` before the SDK
* loads to opt out, e.g. under another host that has its own bridge).
*/
function ensureCore() {
	if (core) return core;
	if (typeof window === "undefined") throw new Error("@magelight/sdk needs a window");
	if (window.magelight) return core = window.magelight;
	if (window.__MAGELIGHT_NO_MOCK__) throw new Error("@magelight/sdk: no host and the mock is disabled");
	return core = installMock();
}
/**
* Parse what the host sent on a channel. Objects arrive as JSON text
* (`InteropCall(view, channel, json)`); plain strings pass through when
* they are not JSON. Mirrors what SeverActions' bridge learned in the
* field: never throw on a payload, log and return the raw text.
*/
function parsePayload(raw) {
	if (raw === "") return "";
	const c = raw[0];
	if (c === "{" || c === "[" || c === "\"" || c === "-" || c >= "0" && c <= "9" || raw === "true" || raw === "false" || raw === "null") try {
		return JSON.parse(raw);
	} catch {}
	return raw;
}
var bridge$1 = {
	/** page → host. Objects are JSON-encoded; strings pass through. */
	send(channel, payload) {
		ensureCore().send(channel, payload);
	},
	/** host → page. Payloads that arrived before this call are replayed at once. */
	on(channel, fn) {
		return ensureCore().on(channel, (raw) => fn(parsePayload(raw)));
	},
	/** raw text variant of `on` */
	onRaw(channel, fn) {
		return ensureCore().on(channel, fn);
	},
	/** how many payloads wait on a channel nobody subscribed to yet */
	pending(channel) {
		return ensureCore().pending(channel);
	},
	/** true while this view holds UI mode (cursor up, keyboard to the page) */
	onUIMode(fn) {
		return ensureCore().on("__uimode", (raw) => fn(raw === "1"));
	}
};
// ../ui/src/bridge.js
var bridge = {
	send(channel, payload) {
		bridge$1.send(channel, payload);
	},
	onRaw(channel, heard) {
		return bridge$1.onRaw(channel, heard);
	},
	onPad(heard) {
		window.magelight?.gamepad?.onAction?.(heard);
	},
	padPrompt(action) {
		const label = window.magelight?.gamepad?.getPrompt?.(action)?.label;
		return label ? label : void 0;
	}
};
// ../ui/src/unit.js
var frameUnit = () => window.innerHeight / 1080;
function scale() {
	const value = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ls-scale"));
	return value > 0 ? value : 1;
}
var unit = () => frameUnit() * scale();
function onUnit(fn) {
	window.addEventListener("resize", fn);
	const watch = window.MutationObserver ? new MutationObserver(fn) : null;
	watch?.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["style"]
	});
	return () => {
		window.removeEventListener("resize", fn);
		watch?.disconnect();
	};
}
proxy({});
// ../ui/src/memory.js
var STORE_PREFIX = "lodestar:mem:";
var kept = /* @__PURE__ */ new Map();
var activeSession = null;
function storage() {
	try {
		return typeof localStorage !== "undefined" ? localStorage : null;
	} catch {
		return null;
	}
}
function remember(where, place) {
	if (!where) return;
	kept.set(where, place);
	if (!activeSession) return;
	const store = storage();
	if (!store) return;
	try {
		store.setItem(STORE_PREFIX + where, JSON.stringify(place));
	} catch {}
}
function recall(where) {
	if (!where) return void 0;
	if (kept.has(where)) return kept.get(where);
	if (!activeSession) return void 0;
	const store = storage();
	if (!store) return void 0;
	try {
		const raw = store.getItem(STORE_PREFIX + where);
		if (!raw) return void 0;
		const parsed = JSON.parse(raw);
		kept.set(where, parsed);
		return parsed;
	} catch {
		return;
	}
}
function placeOf(where, items, same) {
	const place = recall(where);
	if (!place || !items?.length) return -1;
	const found = place.id === void 0 ? -1 : items.findIndex((item) => same(item) === place.id);
	const at = Number.isFinite(place.at) ? place.at : 0;
	return found >= 0 ? found : Math.min(Math.max(0, at), items.length - 1);
}
// ../ui/src/index.js
var defaultKeys = {
	up: ["KeyW"],
	down: ["KeyS"],
	left: ["KeyA"],
	right: ["KeyD"],
	accept: ["KeyE"],
	cancel: ["Tab"]
};
var pointer = {
	x: -1,
	y: -1
};
function pointerMoved(event) {
	if (event.clientX === pointer.x && event.clientY === pointer.y) return false;
	pointer = {
		x: event.clientX,
		y: event.clientY
	};
	return true;
}
function keyLabel(code = "") {
	return code.replace(/^(Key|Digit|Arrow)/, "");
}
function padLabel(action) {
	return bridge.padPrompt(action) || {
		accept: "A",
		cancel: "B",
		secondary: "X",
		tertiary: "Y"
	}[action] || "";
}
// ../ui/src/components/Field.svelte
var root$23 = /* @__PURE__ */ from_html(`<span class="art svelte-1t218sz"><!></span>`);
var root_1$14 = /* @__PURE__ */ from_html(`<div class="note svelte-1t218sz"> </div>`);
var root_2$10 = /* @__PURE__ */ from_html(`<div role="group"><span class="light svelte-1t218sz"><span class="bar svelte-1t218sz"></span></span> <!> <div class="text svelte-1t218sz"><div class="label svelte-1t218sz"> </div> <!></div> <div class="control svelte-1t218sz"><!></div></div>`);
function Field($$anchor, $$props) {
	push($$props, true);
	let label = prop($$props, "label", 3, ""), note = prop($$props, "note", 3, ""), tip = prop($$props, "tip", 3, ""), art = prop($$props, "art", 3, ""), selected = prop($$props, "selected", 3, false), disabled = prop($$props, "disabled", 3, false);
	var div = root_2$10();
	let classes;
	var node = sibling(child(div), 2);
	var consequent = ($$anchor) => {
		var span = root$23();
		snippet(child(span), () => $$props.leading);
		reset(span);
		append($$anchor, span);
	};
	var consequent_1 = ($$anchor) => {
		var span_1 = root$23();
		Art(child(span_1), {
			get name() {
				return art();
			},
			size: 40,
			glow: true,
			get lit() {
				return selected();
			}
		});
		reset(span_1);
		append($$anchor, span_1);
	};
	if_block(node, ($$render) => {
		if ($$props.leading) $$render(consequent);
		else if (art()) $$render(consequent_1, 1);
	});
	var div_1 = sibling(node, 2);
	var div_2 = child(div_1);
	var text = only_child(div_2, true);
	var node_3 = sibling(div_2, 2);
	var consequent_2 = ($$anchor) => {
		var div_3 = root_1$14();
		var text_1 = only_child(div_3, true);
		template_effect(() => set_text(text_1, note()));
		append($$anchor, div_3);
	};
	if_block(node_3, ($$render) => {
		if (note()) $$render(consequent_2);
	});
	reset(div_1);
	var div_4 = sibling(div_1, 2);
	snippet(child(div_4), () => $$props.children ?? noop);
	reset(div_4);
	reset(div);
	template_effect(() => {
		classes = set_class(div, 1, "field svelte-1t218sz", null, classes, {
			selected: selected(),
			disabled: disabled()
		});
		set_attribute(div, "aria-label", label());
		set_attribute(div, "title", tip() || void 0);
		set_text(text, label());
	});
	delegated("mousemove", div, (event) => pointerMoved(event) && $$props.onenter?.());
	append($$anchor, div);
	pop();
}
delegate(["mousemove"]);
// src/Field.ce.svelte
var root$22 = /* @__PURE__ */ from_html(`<div class="ls-content" data-part="content"></div>`);
function Field_ce($$anchor, $$props) {
	push($$props, true);
	let label = prop($$props, "label", 7), note = prop($$props, "note", 7), art = prop($$props, "art", 7), selected = prop($$props, "selected", 7), disabled = prop($$props, "disabled", 7);
	const host = $$props.$$host;
	takeContent(host);
	let body = /* @__PURE__ */ state(void 0);
	user_effect(() => placeContent(host, get(body)));
	function entered() {
		host.dispatchEvent(new CustomEvent("enter", {
			detail: {},
			bubbles: true
		}));
	}
	var $$exports = {
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get note() {
			return note();
		},
		set note($$value) {
			note($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
			flushSync();
		},
		get disabled() {
			return disabled();
		},
		set disabled($$value) {
			disabled($$value);
			flushSync();
		}
	};
	Field($$anchor, {
		get label() {
			return label();
		},
		get note() {
			return note();
		},
		get art() {
			return art();
		},
		get selected() {
			return selected();
		},
		get disabled() {
			return disabled();
		},
		onenter: entered,
		children: ($$anchor, $$slotProps) => {
			var div = root$22();
			bind_this(div, ($$value) => set(body, $$value), () => get(body));
			append($$anchor, div);
		},
		$$slots: { default: true }
	});
	return pop($$exports);
}
customElements.define("ls-field", create_custom_element(Field_ce, {
	label: { type: "String" },
	note: { type: "String" },
	art: { type: "String" },
	selected: { type: "Boolean" },
	disabled: { type: "Boolean" }
}, [], [], void 0, holder));
// src/press.js
function pressKeys(host, find) {
	const down = (event) => {
		if (event.key !== "Enter" && event.key !== " ") return;
		const button = find(event);
		if (!button) return;
		event.preventDefault();
		event.stopPropagation();
		if (!event.repeat) button.click();
	};
	const up = (event) => {
		if (event.key === " " && find(event)) event.preventDefault();
	};
	host.addEventListener("keydown", down);
	host.addEventListener("keyup", up);
	return () => {
		host.removeEventListener("keydown", down);
		host.removeEventListener("keyup", up);
	};
}
// src/Button.ce.svelte
function Button_ce($$anchor, $$props) {
	push($$props, true);
	let label = prop($$props, "label", 7), icon = prop($$props, "icon", 7), art = prop($$props, "art", 7), kind = prop($$props, "kind", 7), selected = prop($$props, "selected", 7), disabled = prop($$props, "disabled", 7), show = prop($$props, "show", 7);
	const host = $$props.$$host;
	user_effect(() => pressKeys(host, (event) => event.target.closest?.("button")));
	function raise(name) {
		host.dispatchEvent(new CustomEvent(name, {
			detail: {},
			bubbles: true
		}));
	}
	var $$exports = {
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get icon() {
			return icon();
		},
		set icon($$value) {
			icon($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		},
		get kind() {
			return kind();
		},
		set kind($$value) {
			kind($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
			flushSync();
		},
		get disabled() {
			return disabled();
		},
		set disabled($$value) {
			disabled($$value);
			flushSync();
		},
		get show() {
			return show();
		},
		set show($$value) {
			show($$value);
			flushSync();
		}
	};
	Button($$anchor, {
		get label() {
			return label();
		},
		get icon() {
			return icon();
		},
		get art() {
			return art();
		},
		get kind() {
			return kind();
		},
		get selected() {
			return selected();
		},
		get disabled() {
			return disabled();
		},
		get show() {
			return show();
		},
		onpick: () => raise("pick"),
		onenter: () => raise("enter")
	});
	return pop($$exports);
}
customElements.define("ls-button", create_custom_element(Button_ce, {
	label: { type: "String" },
	icon: { type: "String" },
	art: { type: "String" },
	kind: { type: "String" },
	selected: { type: "Boolean" },
	disabled: { type: "Boolean" },
	show: { type: "String" }
}, [], [], void 0, early));
// ../ui/src/components/Choice.svelte
var root$21 = /* @__PURE__ */ from_html(`<div class="value svelte-1tjvxok"> </div>`);
var root_1$13 = /* @__PURE__ */ from_html(`<span></span>`);
var root_2$9 = /* @__PURE__ */ from_html(`<div role="group"><button class="step svelte-1tjvxok" aria-label="Previous"><!></button> <div class="middle svelte-1tjvxok"><!> <div class="pips svelte-1tjvxok"></div></div> <button class="step svelte-1tjvxok" aria-label="Next"><!></button></div>`);
function Choice($$anchor, $$props) {
	push($$props, true);
	let options = prop($$props, "options", 19, () => []), value = prop($$props, "value", 15), selected = prop($$props, "selected", 3, false), disabled = prop($$props, "disabled", 3, false), label = prop($$props, "label", 3, "");
	const all = /* @__PURE__ */ user_derived(() => options().map((option) => typeof option === "object" ? option : {
		value: option,
		label: String(option)
	}));
	const at = /* @__PURE__ */ user_derived(() => Math.max(0, get(all).findIndex((option) => option.value === value())));
	function nudge(by) {
		const next = get(at) + by;
		if (disabled() || next < 0 || next >= get(all).length) return;
		value(get(all)[next].value);
		$$props.onchange?.(value());
	}
	var $$exports = { nudge };
	var div = root_2$9();
	let classes;
	var button = child(div);
	Icon(child(button), {
		name: "left",
		size: 18
	});
	reset(button);
	var div_1 = sibling(button, 2);
	var node_1 = child(div_1);
	key(node_1, () => get(at), ($$anchor) => {
		var div_2 = root$21();
		var text = only_child(div_2, true);
		template_effect(() => set_text(text, get(all)[get(at)]?.label ?? ""));
		append($$anchor, div_2);
	});
	var div_3 = sibling(node_1, 2);
	each(div_3, 21, () => get(all), index, ($$anchor, _, pip) => {
		var span = root_1$13();
		let classes_1;
		template_effect(() => classes_1 = set_class(span, 1, "svelte-1tjvxok", null, classes_1, { lit: pip === get(at) }));
		append($$anchor, span);
	});
	reset(div_3);
	reset(div_1);
	var button_1 = sibling(div_1, 2);
	Icon(child(button_1), {
		name: "right",
		size: 18
	});
	reset(button_1);
	reset(div);
	template_effect(() => {
		classes = set_class(div, 1, "choice svelte-1tjvxok", null, classes, {
			selected: selected(),
			disabled: disabled()
		});
		set_attribute(div, "aria-label", label());
		button.disabled = disabled() || get(at) === 0;
		button_1.disabled = disabled() || get(at) === get(all).length - 1;
	});
	delegated("click", button, () => nudge(-1));
	delegated("click", button_1, () => nudge(1));
	append($$anchor, div);
	return pop($$exports);
}
delegate(["click"]);
// src/Choice.ce.svelte
function Choice_ce($$anchor, $$props) {
	push($$props, true);
	let options = prop($$props, "options", 7), value = prop($$props, "value", 7), selected = prop($$props, "selected", 7), disabled = prop($$props, "disabled", 7), label = prop($$props, "label", 7);
	const host = $$props.$$host;
	let inner;
	function nudge(by) {
		inner?.nudge(by);
	}
	user_effect(() => {
		host.querySelector("[role=group]")?.setAttribute("tabindex", disabled() ? "-1" : "0");
		for (const step of host.querySelectorAll("[role=group] > button")) step.tabIndex = -1;
	});
	user_effect(() => {
		const down = (event) => {
			if (disabled() || event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
			event.preventDefault();
			event.stopPropagation();
			inner?.nudge(event.key === "ArrowLeft" ? -1 : 1);
		};
		host.addEventListener("keydown", down);
		return () => host.removeEventListener("keydown", down);
	});
	function changed(next) {
		value(next);
		host.dispatchEvent(new CustomEvent("change", {
			detail: { value: next },
			bubbles: true
		}));
	}
	var $$exports = {
		nudge,
		get options() {
			return options();
		},
		set options($$value) {
			options($$value);
			flushSync();
		},
		get value() {
			return value();
		},
		set value($$value) {
			value($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
			flushSync();
		},
		get disabled() {
			return disabled();
		},
		set disabled($$value) {
			disabled($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		}
	};
	bind_this(Choice($$anchor, {
		get options() {
			return options();
		},
		get value() {
			return value();
		},
		get selected() {
			return selected();
		},
		get disabled() {
			return disabled();
		},
		get label() {
			return label();
		},
		onchange: changed
	}), ($$value) => inner = $$value, () => inner);
	return pop($$exports);
}
customElements.define("ls-choice", create_custom_element(Choice_ce, {
	options: { type: "Array" },
	value: {
		reflect: true,
		type: "String"
	},
	selected: { type: "Boolean" },
	disabled: { type: "Boolean" },
	label: { type: "String" }
}, [], ["nudge"], void 0, early));
// ../ui/src/components/TextEntry.svelte
var root$20 = /* @__PURE__ */ from_html(`<input class="entry svelte-14w7xe0" spellcheck="false"/>`);
function TextEntry($$anchor, $$props) {
	push($$props, true);
	let value = prop($$props, "value", 15, ""), label = prop($$props, "label", 3, ""), most = prop($$props, "most", 3, 0), select = prop($$props, "select", 3, false), readonly = prop($$props, "readonly", 3, false), keepFocus = prop($$props, "keepFocus", 3, true);
	let field;
	let gone = false;
	function focus() {
		field?.focus();
		if (select()) field?.select();
	}
	function onBlur(event) {
		if (!keepFocus() || gone) return;
		const next = event.relatedTarget;
		if (next && next !== field && (next.tagName === "INPUT" || next.tagName === "TEXTAREA")) return;
		field?.focus();
	}
	onMount(() => {
		focus();
		return () => {
			gone = true;
			field?.blur();
		};
	});
	var $$exports = { focus };
	var input = root$20();
	remove_input_defaults(input);
	bind_this(input, ($$value) => field = $$value, () => field);
	template_effect(() => {
		set_attribute(input, "aria-label", label());
		set_attribute(input, "maxlength", most() || void 0);
		input.readOnly = readonly();
	});
	delegated("input", input, () => $$props.oninput?.());
	delegated("keydown", input, (event) => $$props.onkey?.(event));
	event("blur", input, onBlur);
	bind_value(input, value);
	append($$anchor, input);
	return pop($$exports);
}
delegate(["input", "keydown"]);
// src/TextEntry.ce.svelte
function TextEntry_ce($$anchor, $$props) {
	push($$props, true);
	let value = prop($$props, "value", 15, ""), label = prop($$props, "label", 7), most = prop($$props, "most", 7), select = prop($$props, "select", 7), readonly = prop($$props, "readonly", 7), keepFocus = prop($$props, "keepFocus", 7, false);
	const host = $$props.$$host;
	const pages = /* @__PURE__ */ new Set([
		"Enter",
		"Escape",
		"Tab",
		"ArrowUp",
		"ArrowDown"
	]);
	user_effect(() => {
		const field = host.querySelector("input");
		const typed = (event) => {
			event.stopPropagation();
			host.dispatchEvent(new CustomEvent("input", {
				detail: { value: field.value },
				bubbles: true
			}));
		};
		const selected = (event) => event.stopPropagation();
		const down = (event) => {
			if (!pages.has(event.key)) event.stopPropagation();
		};
		field.addEventListener("input", typed);
		field.addEventListener("select", selected);
		host.addEventListener("keydown", down);
		return () => {
			field.removeEventListener("input", typed);
			field.removeEventListener("select", selected);
			host.removeEventListener("keydown", down);
		};
	});
	var $$exports = {
		get value() {
			return value();
		},
		set value($$value = "") {
			value($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get most() {
			return most();
		},
		set most($$value) {
			most($$value);
			flushSync();
		},
		get select() {
			return select();
		},
		set select($$value) {
			select($$value);
			flushSync();
		},
		get readonly() {
			return readonly();
		},
		set readonly($$value) {
			readonly($$value);
			flushSync();
		},
		get keepFocus() {
			return keepFocus();
		},
		set keepFocus($$value = false) {
			keepFocus($$value);
			flushSync();
		}
	};
	TextEntry($$anchor, {
		get label() {
			return label();
		},
		get most() {
			return most();
		},
		get select() {
			return select();
		},
		get readonly() {
			return readonly();
		},
		get keepFocus() {
			return keepFocus();
		},
		get value() {
			return value();
		},
		set value($$value) {
			value($$value);
		}
	});
	return pop($$exports);
}
customElements.define("ls-text-entry", create_custom_element(TextEntry_ce, {
	value: {
		reflect: true,
		type: "String"
	},
	label: { type: "String" },
	most: { type: "Number" },
	select: { type: "Boolean" },
	readonly: { type: "Boolean" },
	keepFocus: {
		attribute: "keep-focus",
		type: "Boolean"
	}
}, [], [], void 0, early));
// ../ui/src/components/Title.svelte
var root$19 = /* @__PURE__ */ from_html(`<span class="art svelte-13pu5l1"><!></span>`);
var root_1$12 = /* @__PURE__ */ from_html(`<div><!> <div class="words"><h1 class="svelte-13pu5l1"> </h1> <div class="under svelte-13pu5l1"><span class="pip svelte-13pu5l1"></span></div></div></div>`);
function Title($$anchor, $$props) {
	push($$props, true);
	let name = prop($$props, "name", 3, ""), art = prop($$props, "art", 3, "");
	const stone = /* @__PURE__ */ user_derived(() => art() ? stones[art()] ?? "turquoise" : "");
	var div = root_1$12();
	var node = child(div);
	var consequent = ($$anchor) => {
		var span = root$19();
		Art(child(span), {
			get name() {
				return art();
			},
			size: 84,
			glow: true,
			lit: true
		});
		reset(span);
		append($$anchor, span);
	};
	if_block(node, ($$render) => {
		if (art()) $$render(consequent);
	});
	var div_1 = sibling(node, 2);
	var text = only_child(child(div_1), true);
	next(2);
	reset(div_1);
	reset(div);
	template_effect(() => {
		set_class(div, 1, `title ${get(stone) ?? ""}`, "svelte-13pu5l1");
		set_text(text, name());
	});
	append($$anchor, div);
	pop();
}
// src/Title.ce.svelte
function Title_ce($$anchor, $$props) {
	push($$props, true);
	let name = prop($$props, "name", 7), art = prop($$props, "art", 7);
	var $$exports = {
		get name() {
			return name();
		},
		set name($$value) {
			name($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		}
	};
	Title($$anchor, {
		get name() {
			return name();
		},
		get art() {
			return art();
		}
	});
	return pop($$exports);
}
customElements.define("ls-title", create_custom_element(Title_ce, {
	name: { type: "String" },
	art: { type: "String" }
}, [], [], void 0, early));
// ../ui/src/components/KeyCap.svelte
var root$18 = /* @__PURE__ */ from_html(`<span class="cap key svelte-1c8z24a"> </span>`);
var root_1$11 = /* @__PURE__ */ from_html(`<span class="cap glyph svelte-1c8z24a"><!></span>`);
var root_2$8 = /* @__PURE__ */ from_svg(`<svg viewBox="0 0 24 24" class="svelte-1c8z24a"><path></path></svg>`);
var root_3$8 = /* @__PURE__ */ from_html(`<span><!></span>`);
var root_4$4 = /* @__PURE__ */ from_html(`<span class="cap bumper svelte-1c8z24a"> </span>`);
function KeyCap($$anchor, $$props) {
	let label = prop($$props, "label", 3, ""), pad = prop($$props, "pad", 3, false);
	const faces = {
		A: "a",
		B: "b",
		X: "x",
		Y: "y",
		Cross: "x",
		Circle: "b",
		Square: "sq",
		Triangle: "tri"
	};
	const shapes = {
		Cross: "M7 7L17 17M17 7L7 17",
		Circle: "M18 12A6 6 0 1 0 6 12A6 6 0 1 0 18 12Z",
		Square: "M7 7H17V17H7Z",
		Triangle: "M12 6L18 17H6Z"
	};
	var fragment = comment();
	var node = first_child(fragment);
	var consequent = ($$anchor) => {
		var span = root$18();
		var text = only_child(span, true);
		template_effect(() => set_text(text, label()));
		append($$anchor, span);
	};
	var consequent_1 = ($$anchor) => {
		var span_1 = root_1$11();
		Icon(child(span_1), {
			get name() {
				return label();
			},
			size: 24
		});
		reset(span_1);
		append($$anchor, span_1);
	};
	var consequent_3 = ($$anchor) => {
		var span_2 = root_3$8();
		var node_2 = child(span_2);
		var consequent_2 = ($$anchor) => {
			var svg = root_2$8();
			var path = only_child(svg);
			template_effect(() => {
				set_attribute(svg, "aria-label", label());
				set_attribute(path, "d", shapes[label()]);
			});
			append($$anchor, svg);
		};
		var alternate = ($$anchor) => {
			var text_1 = text();
			template_effect(() => set_text(text_1, label()));
			append($$anchor, text_1);
		};
		if_block(node_2, ($$render) => {
			if (label() in shapes) $$render(consequent_2);
			else $$render(alternate, -1);
		});
		reset(span_2);
		template_effect(() => set_class(span_2, 1, `cap face ${faces[label()] ?? ""}`, "svelte-1c8z24a"));
		append($$anchor, span_2);
	};
	var alternate_1 = ($$anchor) => {
		var span_3 = root_4$4();
		var text_2 = only_child(span_3, true);
		template_effect(() => set_text(text_2, label()));
		append($$anchor, span_3);
	};
	if_block(node, ($$render) => {
		if (!pad()) $$render(consequent);
		else if (label() === "dpad" || label() === "stick") $$render(consequent_1, 1);
		else if (label() in faces) $$render(consequent_3, 2);
		else $$render(alternate_1, -1);
	});
	append($$anchor, fragment);
}
// ../ui/src/components/Hint.svelte
var root$17 = /* @__PURE__ */ from_html(`<span class="caps kb svelte-wb9ii2"></span>`);
var root_1$10 = /* @__PURE__ */ from_html(`<span class="caps gp svelte-wb9ii2"></span>`);
var root_2$7 = /* @__PURE__ */ from_html(`<span class="label svelte-wb9ii2"> </span>`);
var root_3$7 = /* @__PURE__ */ from_html(`<!> <!> <!>`, 1);
function Hint($$anchor, $$props) {
	push($$props, true);
	let label = prop($$props, "label", 3, ""), keys = prop($$props, "keys", 19, () => []), pad = prop($$props, "pad", 19, () => []), device = prop($$props, "device", 3, "auto");
	var fragment = comment();
	element(first_child(fragment), () => $$props.onpick ? "button" : "span", false, ($$element, $$anchor) => {
		attribute_effect($$element, () => ({
			class: `hint ${device() ?? ""}`,
			onclick: $$props.onpick,
			role: $$props.onpick ? "button" : void 0,
			[CLASS]: { live: !!$$props.onpick }
		}), void 0, void 0, void 0, "svelte-wb9ii2");
		var fragment_1 = root_3$7();
		var node_1 = first_child(fragment_1);
		var consequent = ($$anchor) => {
			var span = root$17();
			each(span, 21, keys, index, ($$anchor, key) => {
				KeyCap($$anchor, { get label() {
					return get(key);
				} });
			});
			reset(span);
			append($$anchor, span);
		};
		if_block(node_1, ($$render) => {
			if (keys().length) $$render(consequent);
		});
		var node_2 = sibling(node_1, 2);
		var consequent_1 = ($$anchor) => {
			var span_1 = root_1$10();
			each(span_1, 21, pad, index, ($$anchor, control) => {
				KeyCap($$anchor, {
					get label() {
						return get(control);
					},
					pad: true
				});
			});
			reset(span_1);
			append($$anchor, span_1);
		};
		if_block(node_2, ($$render) => {
			if (pad().length) $$render(consequent_1);
		});
		var node_3 = sibling(node_2, 2);
		var consequent_2 = ($$anchor) => {
			var span_2 = root_2$7();
			var text = only_child(span_2, true);
			template_effect(() => set_text(text, label()));
			append($$anchor, span_2);
		};
		if_block(node_3, ($$render) => {
			if (label()) $$render(consequent_2);
		});
		append($$anchor, fragment_1);
	});
	append($$anchor, fragment);
	pop();
}
// ../ui/src/components/TabBar.svelte
var root$16 = /* @__PURE__ */ from_html(`<span class="icon art svelte-6xhb3"><!></span>`);
var root_1$9 = /* @__PURE__ */ from_html(`<span class="icon svelte-6xhb3"><!></span>`);
var root_2$6 = /* @__PURE__ */ from_html(`<span class="count svelte-6xhb3"> </span>`);
var root_3$6 = /* @__PURE__ */ from_html(`<button class="tab svelte-6xhb3" data-part="tab" role="tab"><!> <span class="label svelte-6xhb3"> </span> <!></button>`);
var root_4$3 = /* @__PURE__ */ from_html(`<nav><!> <div class="strip svelte-6xhb3" role="tablist"><!> <span data-part="underline"></span> <span></span></div> <!></nav>`);
function TabBar($$anchor, $$props) {
	push($$props, true);
	let tabs = prop($$props, "tabs", 19, () => []), selected = prop($$props, "selected", 15), size = prop($$props, "size", 3, "large"), stacked = prop($$props, "stacked", 3, false), tight = prop($$props, "tight", 3, false), align = prop($$props, "align", 3, "center"), keys = prop($$props, "keys", 19, () => []), pad = prop($$props, "pad", 19, () => ["LB", "RB"]), device = prop($$props, "device", 3, "auto");
	const artSize = /* @__PURE__ */ user_derived(() => stacked() ? size() === "large" ? 56 : tight() ? 46 : 40 : size() === "large" ? 46 : 28);
	let strip;
	let mark = /* @__PURE__ */ state(proxy({
		x: 0,
		w: 0,
		shown: false
	}));
	function place() {
		const label = strip?.querySelector("[aria-selected=\"true\"] .label");
		if (!label) {
			set(mark, {
				...get(mark),
				shown: false
			}, true);
			return;
		}
		const here = label.getBoundingClientRect();
		const frame = strip.getBoundingClientRect();
		set(mark, {
			x: here.left - frame.left,
			w: here.width,
			shown: true
		}, true);
	}
	user_effect(() => {
		selected();
		tabs();
		tick().then(place);
	});
	onMount(() => {
		document.fonts?.ready?.then(place);
		window.addEventListener("resize", place);
		const watch = typeof ResizeObserver === "function" ? new ResizeObserver(place) : null;
		watch?.observe(strip);
		return () => {
			window.removeEventListener("resize", place);
			watch?.disconnect();
		};
	});
	function choose(id) {
		selected(id);
		$$props.onselect?.(id);
	}
	var nav = root_4$3();
	let classes;
	var node = child(nav);
	var consequent = ($$anchor) => {
		{
			let $0 = /* @__PURE__ */ user_derived(() => keys().slice(0, 1));
			let $1 = /* @__PURE__ */ user_derived(() => pad().slice(0, 1));
			Hint($$anchor, {
				get keys() {
					return get($0);
				},
				get pad() {
					return get($1);
				},
				get device() {
					return device();
				}
			});
		}
	};
	if_block(node, ($$render) => {
		if (keys()[0] || pad()[0]) $$render(consequent);
	});
	var div = sibling(node, 2);
	var node_1 = child(div);
	each(node_1, 17, tabs, (tab) => tab.id, ($$anchor, tab) => {
		var button = root_3$6();
		var node_2 = child(button);
		var consequent_1 = ($$anchor) => {
			var span = root$16();
			var node_3 = child(span);
			{
				let $0 = /* @__PURE__ */ user_derived(() => get(tab).id === selected());
				Art(node_3, {
					get name() {
						return get(tab).art;
					},
					get size() {
						return get(artSize);
					},
					glow: true,
					get lit() {
						return get($0);
					}
				});
			}
			reset(span);
			append($$anchor, span);
		};
		var consequent_2 = ($$anchor) => {
			var span_1 = root_1$9();
			var node_4 = child(span_1);
			{
				let $0 = /* @__PURE__ */ user_derived(() => size() === "large" ? 24 : 20);
				Icon(node_4, {
					get name() {
						return get(tab).icon;
					},
					get size() {
						return get($0);
					}
				});
			}
			reset(span_1);
			append($$anchor, span_1);
		};
		if_block(node_2, ($$render) => {
			if (get(tab).art) $$render(consequent_1);
			else if (get(tab).icon) $$render(consequent_2, 1);
		});
		var span_2 = sibling(node_2, 2);
		var text = only_child(span_2, true);
		var node_5 = sibling(span_2, 2);
		var consequent_3 = ($$anchor) => {
			var span_3 = root_2$6();
			var text_1 = only_child(span_3, true);
			template_effect(() => set_text(text_1, get(tab).count));
			append($$anchor, span_3);
		};
		if_block(node_5, ($$render) => {
			if (get(tab).count != null) $$render(consequent_3);
		});
		reset(button);
		template_effect(() => {
			set_attribute(button, "aria-selected", get(tab).id === selected());
			button.disabled = get(tab).disabled;
			set_text(text, get(tab).label);
		});
		delegated("click", button, () => choose(get(tab).id));
		append($$anchor, button);
	});
	var span_4 = sibling(node_1, 2);
	let classes_1;
	let styles;
	var span_5 = sibling(span_4, 2);
	let classes_2;
	let styles_1;
	reset(div);
	bind_this(div, ($$value) => strip = $$value, () => strip);
	var node_6 = sibling(div, 2);
	var consequent_4 = ($$anchor) => {
		{
			let $0 = /* @__PURE__ */ user_derived(() => keys().slice(1, 2));
			let $1 = /* @__PURE__ */ user_derived(() => pad().slice(1, 2));
			Hint($$anchor, {
				get keys() {
					return get($0);
				},
				get pad() {
					return get($1);
				},
				get device() {
					return device();
				}
			});
		}
	};
	if_block(node_6, ($$render) => {
		if (keys()[1] || pad()[1]) $$render(consequent_4);
	});
	reset(nav);
	template_effect(() => {
		classes = set_class(nav, 1, `tabs ${size() ?? ""} ${align() ?? ""}`, "svelte-6xhb3", classes, {
			stacked: stacked(),
			tight: tight()
		});
		classes_1 = set_class(span_4, 1, "mark svelte-6xhb3", null, classes_1, { shown: get(mark).shown });
		styles = set_style(span_4, "", styles, { transform: `translateX(${get(mark).x ?? ""}px) scaleX(${get(mark).w / 100})` });
		classes_2 = set_class(span_5, 1, "pip svelte-6xhb3", null, classes_2, { shown: get(mark).shown });
		styles_1 = set_style(span_5, "", styles_1, { transform: `translateX(${get(mark).x + get(mark).w / 2}px) rotate(45deg)` });
	});
	append($$anchor, nav);
	pop();
}
delegate(["click"]);
// src/TabBar.ce.svelte
function TabBar_ce($$anchor, $$props) {
	push($$props, true);
	let tabs = prop($$props, "tabs", 7), selected = prop($$props, "selected", 15), size = prop($$props, "size", 7), stacked = prop($$props, "stacked", 7), tight = prop($$props, "tight", 7), align = prop($$props, "align", 7), keys = prop($$props, "keys", 7), pad = prop($$props, "pad", 7), device = prop($$props, "device", 7);
	const host = $$props.$$host;
	let chosen = selected();
	user_effect(() => {
		if (selected() === chosen) return;
		chosen = selected();
		host.dispatchEvent(new CustomEvent("select", {
			detail: { id: selected() },
			bubbles: true
		}));
	});
	const tabOf = (event) => event.target.closest?.("[role=tab]");
	user_effect(() => pressKeys(host, tabOf));
	user_effect(() => {
		const down = (event) => {
			if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" || !tabOf(event)) return;
			event.preventDefault();
			event.stopPropagation();
			const buttons = [...host.querySelectorAll("[role=tab]")];
			const by = event.key === "ArrowLeft" ? -1 : 1;
			let at = buttons.indexOf(tabOf(event)) + by;
			while (tabs()[at]?.disabled) at += by;
			if (!tabs()[at]) return;
			selected(tabs()[at].id);
			buttons[at].focus();
		};
		host.addEventListener("keydown", down);
		return () => host.removeEventListener("keydown", down);
	});
	var $$exports = {
		get tabs() {
			return tabs();
		},
		set tabs($$value) {
			tabs($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
			flushSync();
		},
		get size() {
			return size();
		},
		set size($$value) {
			size($$value);
			flushSync();
		},
		get stacked() {
			return stacked();
		},
		set stacked($$value) {
			stacked($$value);
			flushSync();
		},
		get tight() {
			return tight();
		},
		set tight($$value) {
			tight($$value);
			flushSync();
		},
		get align() {
			return align();
		},
		set align($$value) {
			align($$value);
			flushSync();
		},
		get keys() {
			return keys();
		},
		set keys($$value) {
			keys($$value);
			flushSync();
		},
		get pad() {
			return pad();
		},
		set pad($$value) {
			pad($$value);
			flushSync();
		},
		get device() {
			return device();
		},
		set device($$value) {
			device($$value);
			flushSync();
		}
	};
	TabBar($$anchor, {
		get tabs() {
			return tabs();
		},
		get size() {
			return size();
		},
		get stacked() {
			return stacked();
		},
		get tight() {
			return tight();
		},
		get align() {
			return align();
		},
		get keys() {
			return keys();
		},
		get pad() {
			return pad();
		},
		get device() {
			return device();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
		}
	});
	return pop($$exports);
}
customElements.define("ls-tab-bar", create_custom_element(TabBar_ce, {
	tabs: { type: "Array" },
	selected: {
		reflect: true,
		type: "String"
	},
	size: { type: "String" },
	stacked: { type: "Boolean" },
	tight: { type: "Boolean" },
	align: { type: "String" },
	keys: { type: "Array" },
	pad: { type: "Array" },
	device: { type: "String" }
}, [], [], void 0, early));
// ../ui/src/components/Scrollbar.svelte
var root$15 = /* @__PURE__ */ from_html(`<div role="presentation"><div class="thumb svelte-xbcvy5" role="presentation"></div></div>`);
function Scrollbar($$anchor, $$props) {
	push($$props, true);
	let top = prop($$props, "top", 3, 0), size = prop($$props, "size", 3, 1);
	const least = .07;
	let track;
	let dragging = /* @__PURE__ */ state(false);
	let activeDrop = null;
	onMount(() => () => activeDrop?.());
	const length = /* @__PURE__ */ user_derived(() => Math.min(1, Math.max(least, size())));
	const travel = /* @__PURE__ */ user_derived(() => 1 - get(length));
	const at = /* @__PURE__ */ user_derived(() => size() >= 1 ? 0 : Math.min(1, Math.max(0, top() / (1 - size()))) * get(travel));
	function seek(thumbAt) {
		const part = get(travel) > 0 ? Math.min(1, Math.max(0, thumbAt / get(travel))) : 0;
		$$props.onseek?.(part * (1 - size()));
	}
	function grab(event) {
		if (event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		if (!track) return;
		const height = track.getBoundingClientRect().height;
		if (height <= 0) return;
		activeDrop?.();
		const start = event.clientY;
		const from = get(at);
		set(dragging, true);
		const move = (moved) => seek(from + (moved.clientY - start) / height);
		const drop = () => {
			set(dragging, false);
			activeDrop = null;
			window.removeEventListener("mousemove", move);
			window.removeEventListener("mouseup", drop);
			window.removeEventListener("blur", drop);
		};
		activeDrop = drop;
		window.addEventListener("mousemove", move);
		window.addEventListener("mouseup", drop);
		window.addEventListener("blur", drop);
	}
	function jump(event) {
		if (event.button !== 0 || !track) return;
		const box = track.getBoundingClientRect();
		if (box.height <= 0) return;
		seek((event.clientY - box.top) / box.height - get(length) / 2);
	}
	var div = root$15();
	let classes;
	var div_1 = child(div);
	let styles;
	reset(div);
	bind_this(div, ($$value) => track = $$value, () => track);
	template_effect(() => {
		classes = set_class(div, 1, "bar svelte-xbcvy5", null, classes, { dragging: get(dragging) });
		styles = set_style(div_1, "", styles, {
			height: `${get(length) * 100}%`,
			top: `${get(at) * 100}%`
		});
	});
	delegated("mousedown", div, jump);
	delegated("mousedown", div_1, grab);
	append($$anchor, div);
	pop();
}
delegate(["mousedown"]);
// ../ui/src/components/List.svelte
var root$14 = /* @__PURE__ */ from_html(`<div><span class="bar svelte-1bmky5r"></span></div>`);
var root_1$8 = /* @__PURE__ */ from_html(`<div><!></div>`);
var root_2$5 = /* @__PURE__ */ from_html(`<!> <div class="glider svelte-1bmky5r"><div class="rows svelte-1bmky5r"></div></div>`, 1);
var root_3$5 = /* @__PURE__ */ from_html(`<div class="empty svelte-1bmky5r"><!></div>`);
var root_4$2 = /* @__PURE__ */ from_html(`<div><div class="frame svelte-1bmky5r" role="listbox" tabindex="-1"><!></div> <!></div>`);
function List($$anchor, $$props) {
	push($$props, true);
	let items = prop($$props, "items", 19, () => []), selected = prop($$props, "selected", 15, 0), rowHeight = prop($$props, "rowHeight", 3, 56), label = prop($$props, "label", 3, ""), quiet = prop($$props, "quiet", 3, false), hoverSelect = prop($$props, "hoverSelect", 3, true), place = prop($$props, "place", 3, ""), same = prop($$props, "same", 19, () => $$props.key), scrolls = prop($$props, "scrolls", 15, false);
	const spare = 4;
	const glideMs = 140;
	const glideEase = "cubic-bezier(.2, .8, .2, 1)";
	let frame;
	let glider = /* @__PURE__ */ state(void 0);
	let gliding;
	let snapRaf1 = 0;
	let snapRaf2 = 0;
	let byPointer = false;
	let unit$1 = /* @__PURE__ */ state(1);
	let height = /* @__PURE__ */ state(0);
	let top = /* @__PURE__ */ state(0);
	let snap = /* @__PURE__ */ state(false);
	const tall = /* @__PURE__ */ user_derived(() => Math.max(1, rowHeight() * get(unit$1)));
	const total = /* @__PURE__ */ user_derived(() => items().length * get(tall));
	const most = /* @__PURE__ */ user_derived(() => get(total) - get(height) >= 1 ? get(total) - get(height) : 0);
	user_effect(() => {
		scrolls(get(most) > 0);
	});
	const first = /* @__PURE__ */ user_derived(() => Math.max(0, Math.floor(get(top) / get(tall)) - spare));
	const last = /* @__PURE__ */ user_derived(() => Math.min(items().length, Math.ceil((get(top) + get(height)) / get(tall)) + spare));
	const shown = /* @__PURE__ */ user_derived(() => items().slice(get(first), get(last)));
	function measure() {
		set(unit$1, unit(), true);
		set(height, frame?.clientHeight ?? 0, true);
	}
	function adrift() {
		if (!get(glider)) return 0;
		const matrix = /matrix\(([^)]+)\)/.exec(getComputedStyle(get(glider)).transform);
		return matrix ? parseFloat(matrix[1].split(",")[5]) || 0 : 0;
	}
	function cancelSnap() {
		if (snapRaf1) {
			cancelAnimationFrame(snapRaf1);
			snapRaf1 = 0;
		}
		if (snapRaf2) {
			cancelAnimationFrame(snapRaf2);
			snapRaf2 = 0;
		}
	}
	function scrollTo(next, glide = true) {
		next = Math.min(get(most), Math.max(0, next));
		const by = next - get(top);
		if (!by) return;
		const from = get(glider)?.animate && glide ? by + adrift() : 0;
		gliding?.cancel();
		cancelSnap();
		set(top, next, true);
		if (from && Math.abs(from) <= spare * get(tall)) {
			set(snap, false);
			gliding = get(glider).animate([{ transform: `translateY(${from}px)` }, { transform: "translateY(0)" }], {
				duration: glideMs,
				easing: glideEase
			});
		} else {
			set(snap, true);
			snapRaf1 = requestAnimationFrame(() => {
				snapRaf1 = 0;
				snapRaf2 = requestAnimationFrame(() => {
					snapRaf2 = 0;
					set(snap, false);
				});
			});
		}
	}
	user_effect(() => {
		const at = selected();
		const size = get(tall);
		const room = get(height);
		const count = items().length;
		untrack(() => {
			if (byPointer) {
				byPointer = false;
				return;
			}
			if (!room || at < 0 || at >= count) return;
			const margin = room > size * 3 ? size : 0;
			if (at * size - margin < get(top)) scrollTo(at * size - margin);
			else if ((at + 1) * size + margin > get(top) + room) scrollTo((at + 1) * size + margin - room);
		});
	});
	let placed = "";
	const idOf = (item) => same() ? same()(item) : void 0;
	user_effect(() => {
		const where = place();
		const count = items().length;
		const room = get(height);
		untrack(() => {
			if (!where || where === placed || !count || !room) return;
			placed = where;
			const to = placeOf(where, items(), idOf);
			if (to < 0) return;
			const target = nearest(to, 1);
			const savedTop = recall(where)?.top;
			set(top, Math.min(get(most), Math.max(0, Number.isFinite(savedTop) ? savedTop : 0)), true);
			if (target >= 0 && target !== selected()) choose(target);
		});
	});
	user_effect(() => {
		const where = place();
		const at = selected();
		const item = items()[at];
		const scrolled = get(top);
		const room = get(height);
		untrack(() => {
			if (where && where === placed && item && room) remember(where, {
				id: idOf(item),
				at,
				top: scrolled
			});
		});
	});
	user_effect(() => {
		if (untrack(() => get(top)) > get(most)) set(top, get(most), true);
	});
	function stepFrom(from, by) {
		for (let at = from + by; at >= 0 && at < items().length; at += by) if (!$$props.skip?.(items()[at])) return at;
		return from;
	}
	function nearest(at, by) {
		if (at < 0 || at >= items().length) return -1;
		if (!$$props.skip?.(items()[at])) return at;
		const on = stepFrom(at, by);
		if (on !== at) return on;
		const back = stepFrom(at, -by);
		return back !== at ? back : -1;
	}
	function choose(next) {
		if (next < 0 || next === selected()) return;
		selected(next);
		$$props.onselect?.(items()[next], next);
	}
	function act(action, event = {}) {
		const count = items().length;
		if (!count) return false;
		const page = Math.max(1, Math.floor(get(height) / get(tall)) - 1);
		const firstOne = nearest(0, 1);
		const lastOne = nearest(count - 1, -1);
		if (action === "up") choose(stepFrom(selected(), -1) !== selected() ? stepFrom(selected(), -1) : event.repeat ? firstOne : lastOne);
		else if (action === "down") choose(stepFrom(selected(), 1) !== selected() ? stepFrom(selected(), 1) : event.repeat ? lastOne : firstOne);
		else if (action === "pageUp") choose(nearest(Math.max(0, selected() - page), -1));
		else if (action === "pageDown") choose(nearest(Math.min(count - 1, selected() + page), 1));
		else if (action === "first") choose(firstOne);
		else if (action === "last") choose(lastOne);
		else return false;
		return true;
	}
	function rowAt(event) {
		const at = Math.floor((event.clientY - frame.getBoundingClientRect().top + get(top)) / get(tall));
		return at >= 0 && at < items().length ? at : -1;
	}
	function point(event) {
		const at = rowAt(event);
		if (at < 0 || at === selected() || $$props.skip?.(items()[at])) return;
		byPointer = true;
		choose(at);
	}
	function onMove(event) {
		if (hoverSelect() && pointerMoved(event)) point(event);
	}
	function onWheel(event) {
		scrollTo(get(top) + Math.sign(event.deltaY) * get(tall) * 3);
		if (hoverSelect()) point(event);
	}
	function onClick(event) {
		const at = rowAt(event);
		if (at < 0 || $$props.skip?.(items()[at])) return;
		if (hoverSelect()) point(event);
		$$props.onpick?.(items()[at], at);
	}
	function onDown(event) {
		if (event.button !== 2 || !$$props.onaltpick) return;
		const at = rowAt(event);
		if (at < 0 || $$props.skip?.(items()[at])) return;
		point(event);
		$$props.onaltpick(items()[at], at);
	}
	onMount(() => {
		measure();
		const unwatch = onUnit(measure);
		const watch = window.ResizeObserver ? new ResizeObserver(measure) : null;
		watch?.observe(frame);
		return () => {
			cancelSnap();
			gliding?.cancel();
			unwatch();
			watch?.disconnect();
		};
	});
	var $$exports = { act };
	var div = root_4$2();
	let classes;
	var div_1 = child(div);
	var node = child(div_1);
	var consequent_1 = ($$anchor) => {
		var fragment = root_2$5();
		var node_1 = first_child(fragment);
		var consequent = ($$anchor) => {
			var div_2 = root$14();
			let classes_1;
			let styles;
			template_effect(() => {
				classes_1 = set_class(div_2, 1, "light svelte-1bmky5r", null, classes_1, {
					snap: get(snap),
					quiet: quiet()
				});
				styles = set_style(div_2, "", styles, {
					height: `${get(tall) ?? ""}px`,
					transform: `translateY(${selected() * get(tall) - get(top)}px)`
				});
			});
			append($$anchor, div_2);
		};
		if_block(node_1, ($$render) => {
			if (selected() >= 0 && selected() < items().length) $$render(consequent);
		});
		var div_3 = sibling(node_1, 2);
		var div_4 = child(div_3);
		let styles_1;
		each(div_4, 23, () => get(shown), (item, at) => $$props.key ? $$props.key(item) : get(first) + at, ($$anchor, item, at) => {
			var div_5 = root_1$8();
			let classes_2;
			let styles_2;
			snippet(child(div_5), () => $$props.row ?? noop, () => get(item), () => ({
				index: get(first) + get(at),
				selected: get(first) + get(at) === selected()
			}));
			reset(div_5);
			template_effect(($0, $1, $2) => {
				classes_2 = set_class(div_5, 1, "row svelte-1bmky5r", null, classes_2, { skip: $0 });
				set_attribute(div_5, "role", $1);
				set_attribute(div_5, "aria-selected", $2);
				styles_2 = set_style(div_5, "", styles_2, { height: `${get(tall) ?? ""}px` });
			}, [
				() => $$props.skip?.(get(item)),
				() => $$props.skip?.(get(item)) ? "presentation" : "option",
				() => $$props.skip?.(get(item)) ? void 0 : get(first) + get(at) === selected()
			]);
			append($$anchor, div_5);
		});
		reset(div_4);
		reset(div_3);
		bind_this(div_3, ($$value) => set(glider, $$value), () => get(glider));
		template_effect(() => styles_1 = set_style(div_4, "", styles_1, { transform: `translateY(${get(first) * get(tall) - get(top)}px)` }));
		append($$anchor, fragment);
	};
	var alternate = ($$anchor) => {
		var div_6 = root_3$5();
		snippet(child(div_6), () => $$props.empty ?? noop);
		reset(div_6);
		append($$anchor, div_6);
	};
	if_block(node, ($$render) => {
		if (items().length) $$render(consequent_1);
		else $$render(alternate, -1);
	});
	reset(div_1);
	bind_this(div_1, ($$value) => frame = $$value, () => frame);
	var node_4 = sibling(div_1, 2);
	var consequent_2 = ($$anchor) => {
		{
			let $0 = /* @__PURE__ */ user_derived(() => get(top) / get(total));
			let $1 = /* @__PURE__ */ user_derived(() => get(height) / get(total));
			Scrollbar($$anchor, {
				get top() {
					return get($0);
				},
				get size() {
					return get($1);
				},
				onseek: (part) => scrollTo(part * get(total), false)
			});
		}
	};
	if_block(node_4, ($$render) => {
		if (get(most) > 0) $$render(consequent_2);
	});
	reset(div);
	template_effect(() => {
		classes = set_class(div, 1, "list svelte-1bmky5r", null, classes, {
			above: get(top) > 1,
			below: get(top) < get(most) - 1,
			"click-only": !hoverSelect()
		});
		set_attribute(div_1, "aria-label", label());
	});
	delegated("mousemove", div_1, onMove);
	event("wheel", div_1, onWheel);
	delegated("click", div_1, onClick);
	delegated("mousedown", div_1, onDown);
	delegated("contextmenu", div_1, (event) => $$props.onaltpick && event.preventDefault());
	append($$anchor, div);
	return pop($$exports);
}
delegate([
	"mousemove",
	"click",
	"mousedown",
	"contextmenu"
]);
// ../ui/src/components/Filter.svelte
var root$13 = /* @__PURE__ */ from_html(`<span class="caret svelte-17daa0t"></span>`);
var root_1$7 = /* @__PURE__ */ from_html(`<span class="typed svelte-17daa0t"> </span><!>`, 1);
var root_2$4 = /* @__PURE__ */ from_html(`<span class="empty svelte-17daa0t"> </span>`);
var root_3$4 = /* @__PURE__ */ from_html(`<span class="count svelte-17daa0t"> </span> <button class="clear svelte-17daa0t" type="button" title="Clear filter (Esc)" aria-label="Clear filter" tabindex="-1"><!></button>`, 1);
var root_4$1 = /* @__PURE__ */ from_html(`<span class="key svelte-17daa0t"><!></span>`);
var root_5$1 = /* @__PURE__ */ from_html(`<div role="search"><span class="icon svelte-17daa0t"><!></span> <span class="text svelte-17daa0t"><!></span> <!></div>`);
function Filter($$anchor, $$props) {
	push($$props, true);
	let count = prop($$props, "count", 3, 0), total = prop($$props, "total", 3, 0), label = prop($$props, "label", 3, "Filter"), inset = prop($$props, "inset", 3, 96);
	const set = /* @__PURE__ */ user_derived(() => $$props.filter.text.trim() !== "");
	const iconed = /* @__PURE__ */ user_derived(() => inset() >= 63);
	const glass = /* @__PURE__ */ user_derived(() => get(iconed) ? inset() - 45 : 10);
	const gap = /* @__PURE__ */ user_derived(() => Math.max(get(iconed) ? 27 : 10, inset() - get(glass) - 18));
	var div = root_5$1();
	let classes;
	let styles;
	var span = child(div);
	let styles_1;
	Icon(child(span), {
		name: "search",
		size: 18
	});
	reset(span);
	var span_1 = sibling(span, 2);
	var node_1 = child(span_1);
	var consequent_1 = ($$anchor) => {
		var fragment = root_1$7();
		var span_2 = first_child(fragment);
		var text = only_child(span_2, true);
		var node_2 = sibling(span_2);
		var consequent = ($$anchor) => {
			append($$anchor, root$13());
		};
		if_block(node_2, ($$render) => {
			if ($$props.filter.typing) $$render(consequent);
		});
		template_effect(() => set_text(text, $$props.filter.text));
		append($$anchor, fragment);
	};
	var alternate = ($$anchor) => {
		var span_4 = root_2$4();
		var text_1 = only_child(span_4, true);
		template_effect(() => set_text(text_1, label()));
		append($$anchor, span_4);
	};
	if_block(node_1, ($$render) => {
		if ($$props.filter.typing || get(set)) $$render(consequent_1);
		else $$render(alternate, -1);
	});
	reset(span_1);
	var node_3 = sibling(span_1, 2);
	var consequent_2 = ($$anchor) => {
		var fragment_1 = root_3$4();
		var span_5 = first_child(fragment_1);
		var text_2 = only_child(span_5);
		var button = sibling(span_5, 2);
		Icon(child(button), {
			name: "close",
			size: 14
		});
		reset(button);
		template_effect(() => set_text(text_2, `${count() ?? ""} of ${total() ?? ""}`));
		delegated("click", button, (event) => {
			event.stopPropagation();
			$$props.filter.clear();
		});
		append($$anchor, fragment_1);
	};
	var consequent_3 = ($$anchor) => {
		var span_6 = root_4$1();
		var node_5 = child(span_6);
		{
			let $0 = /* @__PURE__ */ user_derived(filterKeyLabel);
			KeyCap(node_5, { get label() {
				return get($0);
			} });
		}
		reset(span_6);
		append($$anchor, span_6);
	};
	if_block(node_3, ($$render) => {
		if (get(set)) $$render(consequent_2);
		else if (!$$props.filter.typing) $$render(consequent_3, 1);
	});
	reset(div);
	template_effect(() => {
		classes = set_class(div, 1, "filter svelte-17daa0t", null, classes, {
			typing: $$props.filter.typing,
			set: get(set)
		});
		set_attribute(div, "aria-label", label());
		styles = set_style(div, "", styles, { "padding-left": `calc(var(--u) * ${get(glass) ?? ""})` });
		styles_1 = set_style(span, "", styles_1, { "margin-right": `calc(var(--u) * ${get(gap) ?? ""})` });
	});
	delegated("click", div, () => $$props.filter.start());
	append($$anchor, div);
	pop();
}
delegate(["click"]);
// src/List.ce.svelte
resetFilters({ press: ["Space"] });
var root$12 = /* @__PURE__ */ from_html(`<!> <!>`, 1);
function List_ce($$anchor, $$props) {
	push($$props, true);
	let items = prop($$props, "items", 7), selected = prop($$props, "selected", 15, 0), rowHeight = prop($$props, "rowHeight", 7), label = prop($$props, "label", 7), filterable = prop($$props, "filterable", 7);
	const host = $$props.$$host;
	let inner;
	let focused = /* @__PURE__ */ state(false);
	const filter = new Filter$1({
		armed: () => filterable() && get(focused),
		onchange: refilter
	});
	const all = /* @__PURE__ */ user_derived(() => items() ?? []);
	const order = /* @__PURE__ */ user_derived(() => {
		const every = get(all).map((_, at) => at);
		return filterable() && filter.text.trim() ? every.filter((at) => filter.test(get(all)[at]?.label ?? "")) : every;
	});
	const shown = /* @__PURE__ */ user_derived(() => get(order).map((at) => get(all)[at]));
	const at = /* @__PURE__ */ user_derived(() => get(order).indexOf(selected()));
	function refilter() {
		if (get(order).length && !get(order).includes(selected())) selected(get(order)[0]);
	}
	user_effect(() => {
		if (!filterable()) untrack(() => filter.clear());
	});
	function act(action, event) {
		return inner?.act(action, event) ?? false;
	}
	function clearFilter() {
		return filter.clear();
	}
	let lit = selected();
	user_effect(() => {
		if (selected() === lit) return;
		lit = selected();
		host.dispatchEvent(new CustomEvent("select", {
			detail: {
				index: selected(),
				item: get(all)[selected()]
			},
			bubbles: true
		}));
	});
	function picked(index) {
		host.dispatchEvent(new CustomEvent("pick", {
			detail: {
				index,
				item: get(all)[index]
			},
			bubbles: true
		}));
	}
	user_effect(() => {
		const frame = host.querySelector("[role=listbox]");
		frame?.setAttribute("tabindex", "0");
		const down = (event) => {
			if (!event.target.closest?.("[role=listbox]")) return;
			if (event.key === "ArrowUp" || event.key === "ArrowDown") {
				event.preventDefault();
				event.stopPropagation();
				inner?.act(event.key === "ArrowUp" ? "up" : "down", event);
			} else if (event.key === "Enter" && get(at) >= 0) {
				event.preventDefault();
				event.stopPropagation();
				if (!event.repeat) picked(selected());
			}
		};
		const focusin = () => set(focused, true);
		const focusout = (event) => set(focused, host.contains(event.relatedTarget), true);
		const press = (event) => {
			if (!event.target.closest?.("[role=search]")) return;
			event.preventDefault();
			frame?.focus();
		};
		host.addEventListener("keydown", down);
		host.addEventListener("focusin", focusin);
		host.addEventListener("focusout", focusout);
		host.addEventListener("mousedown", press);
		return () => {
			host.removeEventListener("keydown", down);
			host.removeEventListener("focusin", focusin);
			host.removeEventListener("focusout", focusout);
			host.removeEventListener("mousedown", press);
		};
	});
	var $$exports = {
		act,
		clearFilter,
		get items() {
			return items();
		},
		set items($$value) {
			items($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value = 0) {
			selected($$value);
			flushSync();
		},
		get rowHeight() {
			return rowHeight();
		},
		set rowHeight($$value) {
			rowHeight($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get filterable() {
			return filterable();
		},
		set filterable($$value) {
			filterable($$value);
			flushSync();
		}
	};
	var fragment = root$12();
	var node = first_child(fragment);
	var consequent = ($$anchor) => {
		Filter($$anchor, {
			get filter() {
				return filter;
			},
			get count() {
				return get(shown).length;
			},
			get total() {
				return get(all).length;
			}
		});
	};
	if_block(node, ($$render) => {
		if (filterable()) $$render(consequent);
	});
	var node_1 = sibling(node, 2);
	var bind_get = () => get(at);
	var bind_set = (to) => selected(get(order)[to]);
	{
		const row = ($$anchor, item = noop, here = noop) => {
			{
				let $0 = /* @__PURE__ */ user_derived(() => filterable() ? filter.text : item().find);
				Row($$anchor, spread_props(item, {
					get selected() {
						return here().selected;
					},
					get find() {
						return get($0);
					}
				}));
			}
		};
		bind_this(List(node_1, {
			get items() {
				return get(shown);
			},
			get selected() {
				return bind_get();
			},
			set selected($$value) {
				bind_set($$value);
			},
			get rowHeight() {
				return rowHeight();
			},
			get label() {
				return label();
			},
			onpick: (_, at) => picked(get(order)[at]),
			row,
			$$slots: { row: true }
		}), ($$value) => inner = $$value, () => inner);
	}
	append($$anchor, fragment);
	return pop($$exports);
}
customElements.define("ls-list", create_custom_element(List_ce, {
	items: { type: "Array" },
	selected: {
		reflect: true,
		type: "Number"
	},
	rowHeight: {
		attribute: "row-height",
		type: "Number"
	},
	label: { type: "String" },
	filterable: { type: "Boolean" }
}, [], ["act", "clearFilter"], void 0, early));
// ../ui/src/components/ScrollArea.svelte
var root$11 = /* @__PURE__ */ from_html(`<div><div class="box svelte-aijm33"><div><!></div></div> <!></div>`);
function ScrollArea($$anchor, $$props) {
	push($$props, true);
	let step = prop($$props, "step", 3, 90);
	let box;
	let content;
	let view = /* @__PURE__ */ state(null);
	function read() {
		if (!box || box.scrollHeight <= box.clientHeight + 1) {
			set(view, null);
			return;
		}
		set(view, {
			top: box.scrollTop / box.scrollHeight,
			size: box.clientHeight / box.scrollHeight,
			above: box.scrollTop > 1,
			below: box.scrollTop + box.clientHeight < box.scrollHeight - 1
		}, true);
	}
	function scroll(by) {
		if (!box) return false;
		const before = box.scrollTop;
		box.scrollTop += by * step() * unit();
		read();
		return box.scrollTop !== before;
	}
	function scrolls() {
		return get(view) !== null;
	}
	function toTop() {
		if (!box) return;
		box.scrollTop = 0;
		read();
	}
	onMount(() => {
		read();
		window.addEventListener("resize", read);
		const watch = window.ResizeObserver ? new ResizeObserver(read) : null;
		watch?.observe(box);
		watch?.observe(content);
		return () => {
			window.removeEventListener("resize", read);
			watch?.disconnect();
		};
	});
	var $$exports = {
		scroll,
		scrolls,
		toTop
	};
	var div = root$11();
	let classes;
	var div_1 = child(div);
	var div_2 = child(div_1);
	snippet(child(div_2), () => $$props.children ?? noop);
	reset(div_2);
	bind_this(div_2, ($$value) => content = $$value, () => content);
	reset(div_1);
	bind_this(div_1, ($$value) => box = $$value, () => box);
	var node_1 = sibling(div_1, 2);
	var consequent = ($$anchor) => {
		Scrollbar($$anchor, {
			get top() {
				return get(view).top;
			},
			get size() {
				return get(view).size;
			},
			onseek: (top) => {
				if (!box) return;
				box.scrollTop = top * box.scrollHeight;
				read();
			}
		});
	};
	if_block(node_1, ($$render) => {
		if (get(view)) $$render(consequent);
	});
	reset(div);
	template_effect(() => classes = set_class(div, 1, "area svelte-aijm33", null, classes, {
		above: get(view)?.above,
		below: get(view)?.below
	}));
	event("wheel", div_1, (event) => scroll(Math.sign(event.deltaY)));
	append($$anchor, div);
	return pop($$exports);
}
// src/ScrollArea.ce.svelte
var root$10 = /* @__PURE__ */ from_html(`<div class="ls-content" data-part="content"></div>`);
function ScrollArea_ce($$anchor, $$props) {
	push($$props, true);
	let step = prop($$props, "step", 7);
	const host = $$props.$$host;
	takeContent(host);
	let body = /* @__PURE__ */ state(void 0);
	let inner;
	user_effect(() => placeContent(host, get(body)));
	function scroll(by) {
		return inner?.scroll(by) ?? false;
	}
	function scrolls() {
		return inner?.scrolls() ?? false;
	}
	function toTop() {
		inner?.toTop();
	}
	var $$exports = {
		scroll,
		scrolls,
		toTop,
		get step() {
			return step();
		},
		set step($$value) {
			step($$value);
			flushSync();
		}
	};
	bind_this(ScrollArea($$anchor, {
		get step() {
			return step();
		},
		children: ($$anchor, $$slotProps) => {
			var div = root$10();
			bind_this(div, ($$value) => set(body, $$value), () => get(body));
			append($$anchor, div);
		},
		$$slots: { default: true }
	}), ($$value) => inner = $$value, () => inner);
	return pop($$exports);
}
customElements.define("ls-scroll-area", create_custom_element(ScrollArea_ce, { step: { type: "Number" } }, [], [
	"scroll",
	"scrolls",
	"toTop"
], void 0, holder));
// src/Rule.ce.svelte
function Rule_ce($$anchor, $$props) {
	push($$props, true);
	let mark = prop($$props, "mark", 7), soft = prop($$props, "soft", 7);
	var $$exports = {
		get mark() {
			return mark();
		},
		set mark($$value) {
			mark($$value);
			flushSync();
		},
		get soft() {
			return soft();
		},
		set soft($$value) {
			soft($$value);
			flushSync();
		}
	};
	Rule($$anchor, {
		get mark() {
			return mark();
		},
		get soft() {
			return soft();
		}
	});
	return pop($$exports);
}
customElements.define("ls-rule", create_custom_element(Rule_ce, {
	mark: { type: "Boolean" },
	soft: { type: "Boolean" }
}, [], [], void 0, early));
// ../ui/src/components/Empty.svelte
var root$9 = /* @__PURE__ */ from_html(`<div class="painted svelte-1pvpy80"><!></div>`);
var root_1$6 = /* @__PURE__ */ from_html(`<div class="seal svelte-1pvpy80"><!></div>`);
var root_2$3 = /* @__PURE__ */ from_html(`<div class="rule svelte-1pvpy80"><!></div> <div class="title svelte-1pvpy80"> </div>`, 1);
var root_3$3 = /* @__PURE__ */ from_html(`<div class="note svelte-1pvpy80"> </div>`);
var root_4 = /* @__PURE__ */ from_html(`<div class="more svelte-1pvpy80"><!></div>`);
var root_5 = /* @__PURE__ */ from_html(`<div class="empty svelte-1pvpy80"><!> <!> <!> <!></div>`);
function Empty($$anchor, $$props) {
	let icon = prop($$props, "icon", 3, "lodestar"), art = prop($$props, "art", 3, ""), title = prop($$props, "title", 3, ""), note = prop($$props, "note", 3, "");
	var div = root_5();
	var node = child(div);
	var consequent = ($$anchor) => {
		var div_1 = root$9();
		Art(child(div_1), {
			get name() {
				return art();
			},
			size: 168,
			glow: true
		});
		reset(div_1);
		append($$anchor, div_1);
	};
	var alternate = ($$anchor) => {
		var div_2 = root_1$6();
		Icon(child(div_2), {
			get name() {
				return icon();
			},
			size: 38
		});
		reset(div_2);
		append($$anchor, div_2);
	};
	if_block(node, ($$render) => {
		if (art()) $$render(consequent);
		else $$render(alternate, -1);
	});
	var node_3 = sibling(node, 2);
	var consequent_1 = ($$anchor) => {
		var fragment = root_2$3();
		var div_3 = first_child(fragment);
		Rule(child(div_3), { mark: true });
		reset(div_3);
		var text = only_child(sibling(div_3, 2), true);
		template_effect(() => set_text(text, title()));
		append($$anchor, fragment);
	};
	if_block(node_3, ($$render) => {
		if (title()) $$render(consequent_1);
	});
	var node_5 = sibling(node_3, 2);
	var consequent_2 = ($$anchor) => {
		var div_5 = root_3$3();
		var text_1 = only_child(div_5, true);
		template_effect(() => set_text(text_1, note()));
		append($$anchor, div_5);
	};
	if_block(node_5, ($$render) => {
		if (note()) $$render(consequent_2);
	});
	var node_6 = sibling(node_5, 2);
	var consequent_3 = ($$anchor) => {
		var div_6 = root_4();
		snippet(child(div_6), () => $$props.children);
		reset(div_6);
		append($$anchor, div_6);
	};
	if_block(node_6, ($$render) => {
		if ($$props.children) $$render(consequent_3);
	});
	reset(div);
	append($$anchor, div);
}
// src/Empty.ce.svelte
var root$8 = /* @__PURE__ */ from_html(`<div class="ls-content" data-part="content"></div>`);
function Empty_ce($$anchor, $$props) {
	push($$props, true);
	const more = ($$anchor) => {
		var div = root$8();
		bind_this(div, ($$value) => set(body, $$value), () => get(body));
		append($$anchor, div);
	};
	let icon = prop($$props, "icon", 7), art = prop($$props, "art", 7), heading = prop($$props, "heading", 7), note = prop($$props, "note", 7);
	const host = $$props.$$host;
	takeContent(host);
	let body = /* @__PURE__ */ state(void 0);
	let filled = /* @__PURE__ */ state(false);
	user_effect(() => {
		placeContent(host, get(body));
		const box = host.body;
		set(filled, box.hasChildNodes(), true);
		const watch = new MutationObserver(() => set(filled, box.hasChildNodes(), true));
		watch.observe(box, { childList: true });
		return () => watch.disconnect();
	});
	var $$exports = {
		get icon() {
			return icon();
		},
		set icon($$value) {
			icon($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		},
		get heading() {
			return heading();
		},
		set heading($$value) {
			heading($$value);
			flushSync();
		},
		get note() {
			return note();
		},
		set note($$value) {
			note($$value);
			flushSync();
		}
	};
	{
		let $0 = /* @__PURE__ */ user_derived(() => get(filled) ? more : void 0);
		Empty($$anchor, {
			get icon() {
				return icon();
			},
			get art() {
				return art();
			},
			get title() {
				return heading();
			},
			get note() {
				return note();
			},
			get children() {
				return get($0);
			}
		});
	}
	return pop($$exports);
}
customElements.define("ls-empty", create_custom_element(Empty_ce, {
	icon: { type: "String" },
	art: { type: "String" },
	heading: { type: "String" },
	note: { type: "String" }
}, [], [], void 0, holder));
// ../ui/src/components/Meter.svelte
var root$7 = /* @__PURE__ */ from_html(`<span class="art svelte-m5chh0"><!></span>`);
var root_1$5 = /* @__PURE__ */ from_html(`<div class="head svelte-m5chh0"><span class="label svelte-m5chh0"> </span> <span class="text svelte-m5chh0"> </span></div>`);
var root_2$2 = /* @__PURE__ */ from_html(`<div class="lost svelte-m5chh0"></div>`);
var root_3$2 = /* @__PURE__ */ from_html(`<div role="meter" aria-valuemin="0"><!> <div class="body svelte-m5chh0"><!> <div class="bar svelte-m5chh0"><div class="track svelte-m5chh0" data-part="track"><!> <div class="fill svelte-m5chh0" data-part="fill"></div> <div class="notches svelte-m5chh0"></div></div> <span class="stud svelte-m5chh0"></span> <span class="stud far svelte-m5chh0"></span></div></div></div>`);
function Meter($$anchor, $$props) {
	let value = prop($$props, "value", 3, 0), max = prop($$props, "max", 3, 100), tone = prop($$props, "tone", 3, "ice"), label = prop($$props, "label", 3, ""), text = prop($$props, "text", 3, ""), art = prop($$props, "art", 3, ""), centered = prop($$props, "centered", 3, false), was = prop($$props, "was", 3, null), end = prop($$props, "end", 3, false), slim = prop($$props, "slim", 3, false);
	const part = /* @__PURE__ */ user_derived(() => max() > 0 ? Math.min(1, Math.max(0, value() / max())) : 0);
	const before = /* @__PURE__ */ user_derived(() => was() !== null && max() > 0 ? Math.min(1, Math.max(0, was() / max())) : 0);
	var div = root_3$2();
	let classes;
	var node = child(div);
	var consequent = ($$anchor) => {
		var span = root$7();
		Art(child(span), {
			get name() {
				return art();
			},
			size: 44,
			glow: true
		});
		reset(span);
		append($$anchor, span);
	};
	if_block(node, ($$render) => {
		if (art()) $$render(consequent);
	});
	var div_1 = sibling(node, 2);
	var node_2 = child(div_1);
	var consequent_1 = ($$anchor) => {
		var div_2 = root_1$5();
		var span_1 = child(div_2);
		var text_1 = only_child(span_1, true);
		var text_2 = only_child(sibling(span_1, 2), true);
		reset(div_2);
		template_effect(() => {
			set_text(text_1, label());
			set_text(text_2, text());
		});
		append($$anchor, div_2);
	};
	if_block(node_2, ($$render) => {
		if (label() || text()) $$render(consequent_1);
	});
	var div_3 = sibling(node_2, 2);
	var div_4 = child(div_3);
	var node_3 = child(div_4);
	var consequent_2 = ($$anchor) => {
		var div_5 = root_2$2();
		let styles;
		template_effect(() => styles = set_style(div_5, "", styles, { transform: `scaleX(${get(before) ?? ""})` }));
		append($$anchor, div_5);
	};
	if_block(node_3, ($$render) => {
		if (was() !== null) $$render(consequent_2);
	});
	var div_6 = sibling(node_3, 2);
	let styles_1;
	next(2);
	reset(div_4);
	next(4);
	reset(div_3);
	reset(div_1);
	reset(div);
	template_effect(() => {
		classes = set_class(div, 1, `meter ${tone() ?? ""}`, "svelte-m5chh0", classes, {
			centered: centered(),
			end: end(),
			slim: slim()
		});
		set_attribute(div, "aria-label", label());
		set_attribute(div, "aria-valuemax", max());
		set_attribute(div, "aria-valuenow", value());
		styles_1 = set_style(div_6, "", styles_1, { transform: `scaleX(${get(part) ?? ""})` });
	});
	append($$anchor, div);
}
// src/Meter.ce.svelte
function Meter_ce($$anchor, $$props) {
	push($$props, true);
	let value = prop($$props, "value", 7), max = prop($$props, "max", 7), tone = prop($$props, "tone", 7), label = prop($$props, "label", 7), text = prop($$props, "text", 7), art = prop($$props, "art", 7), centered = prop($$props, "centered", 7), was = prop($$props, "was", 7), end = prop($$props, "end", 7), slim = prop($$props, "slim", 7);
	var $$exports = {
		get value() {
			return value();
		},
		set value($$value) {
			value($$value);
			flushSync();
		},
		get max() {
			return max();
		},
		set max($$value) {
			max($$value);
			flushSync();
		},
		get tone() {
			return tone();
		},
		set tone($$value) {
			tone($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get text() {
			return text();
		},
		set text($$value) {
			text($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		},
		get centered() {
			return centered();
		},
		set centered($$value) {
			centered($$value);
			flushSync();
		},
		get was() {
			return was();
		},
		set was($$value) {
			was($$value);
			flushSync();
		},
		get end() {
			return end();
		},
		set end($$value) {
			end($$value);
			flushSync();
		},
		get slim() {
			return slim();
		},
		set slim($$value) {
			slim($$value);
			flushSync();
		}
	};
	Meter($$anchor, {
		get value() {
			return value();
		},
		get max() {
			return max();
		},
		get tone() {
			return tone();
		},
		get label() {
			return label();
		},
		get text() {
			return text();
		},
		get art() {
			return art();
		},
		get centered() {
			return centered();
		},
		get was() {
			return was();
		},
		get end() {
			return end();
		},
		get slim() {
			return slim();
		}
	});
	return pop($$exports);
}
customElements.define("ls-meter", create_custom_element(Meter_ce, {
	value: { type: "Number" },
	max: { type: "Number" },
	tone: { type: "String" },
	label: { type: "String" },
	text: { type: "String" },
	art: { type: "String" },
	centered: { type: "Boolean" },
	was: { type: "Number" },
	end: { type: "Boolean" },
	slim: { type: "Boolean" }
}, [], [], void 0, early));
// ../ui/src/components/Tag.svelte
var root$6 = /* @__PURE__ */ from_html(`<span class="art svelte-1hx52ev"><!></span>`);
var root_1$4 = /* @__PURE__ */ from_html(`<span><!> <span class="label"> </span></span>`);
function Tag($$anchor, $$props) {
	let label = prop($$props, "label", 3, ""), icon = prop($$props, "icon", 3, ""), art = prop($$props, "art", 3, ""), tone = prop($$props, "tone", 3, "plain");
	var span = root_1$4();
	var node = child(span);
	var consequent = ($$anchor) => {
		var span_1 = root$6();
		Art(child(span_1), {
			get name() {
				return art();
			},
			size: 22
		});
		reset(span_1);
		append($$anchor, span_1);
	};
	var consequent_1 = ($$anchor) => {
		Icon($$anchor, {
			get name() {
				return icon();
			},
			size: 14
		});
	};
	if_block(node, ($$render) => {
		if (art()) $$render(consequent);
		else if (icon()) $$render(consequent_1, 1);
	});
	var text = only_child(sibling(node, 2), true);
	reset(span);
	template_effect(() => {
		set_class(span, 1, `tag ${tone() ?? ""}`, "svelte-1hx52ev");
		set_text(text, label());
	});
	append($$anchor, span);
}
// src/Tag.ce.svelte
function Tag_ce($$anchor, $$props) {
	push($$props, true);
	let label = prop($$props, "label", 7), icon = prop($$props, "icon", 7), art = prop($$props, "art", 7), tone = prop($$props, "tone", 7);
	var $$exports = {
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get icon() {
			return icon();
		},
		set icon($$value) {
			icon($$value);
			flushSync();
		},
		get art() {
			return art();
		},
		set art($$value) {
			art($$value);
			flushSync();
		},
		get tone() {
			return tone();
		},
		set tone($$value) {
			tone($$value);
			flushSync();
		}
	};
	Tag($$anchor, {
		get label() {
			return label();
		},
		get icon() {
			return icon();
		},
		get art() {
			return art();
		},
		get tone() {
			return tone();
		}
	});
	return pop($$exports);
}
customElements.define("ls-tag", create_custom_element(Tag_ce, {
	label: { type: "String" },
	icon: { type: "String" },
	art: { type: "String" },
	tone: { type: "String" }
}, [], [], void 0, early));
// ../ui/src/components/HintBar.svelte
var fixed = {
	previousTab: "LB",
	nextTab: "RB",
	pageUp: "LT",
	pageDown: "RT",
	up: "dpad",
	down: "dpad",
	left: "dpad",
	right: "dpad"
};
var onPad = (action) => fixed[action] ?? padLabel(action === "back" ? "cancel" : action);
var several = (hint) => Array.isArray(hint.action) ? hint.action : [hint.action];
var unique = (list) => [...new Set(list.filter(Boolean))];
function capsOf(hint, bound) {
	return {
		keys: hint.keys ?? unique(several(hint).map((action) => keyLabel(bound[action]?.[0]))),
		pad: hint.pad ?? unique(several(hint).map(onPad))
	};
}
var root$5 = /* @__PURE__ */ from_html(`<span class="stat svelte-zqjxyl"><!><span class="text svelte-zqjxyl"> </span></span>`);
var root_1$3 = /* @__PURE__ */ from_html(`<span class="dot svelte-zqjxyl"></span>`);
var root_2$1 = /* @__PURE__ */ from_html(`<span><!> <!></span>`);
var root_3$1 = /* @__PURE__ */ from_html(`<footer class="bar svelte-zqjxyl"><div class="line svelte-zqjxyl"><span class="pip svelte-zqjxyl"></span></div> <div class="row svelte-zqjxyl"><div class="left svelte-zqjxyl"><!> <!></div> <div class="hints svelte-zqjxyl"></div></div></footer>`);
function HintBar($$anchor, $$props) {
	push($$props, true);
	let hints = prop($$props, "hints", 19, () => []), bound = prop($$props, "bound", 19, () => ({})), device = prop($$props, "device", 3, "auto"), stats = prop($$props, "stats", 19, () => []);
	let bar;
	let reach = /* @__PURE__ */ state(proxy({
		left: 0,
		right: 0
	}));
	user_effect(() => {
		const measure = () => {
			const box = bar.getBoundingClientRect();
			if (box.width) set(reach, {
				left: box.left,
				right: window.innerWidth - box.right
			}, true);
		};
		measure();
		const watch = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
		watch?.observe(bar);
		window.addEventListener("resize", measure);
		return () => {
			watch?.disconnect();
			window.removeEventListener("resize", measure);
		};
	});
	const lines = /* @__PURE__ */ user_derived(() => hints().map((hint) => ({
		...hint,
		...capsOf(hint, bound())
	})));
	var footer = root_3$1();
	var div = sibling(child(footer), 2);
	var div_1 = child(div);
	var node = child(div_1);
	each(node, 17, stats, index, ($$anchor, stat) => {
		var span = root$5();
		var node_1 = child(span);
		Art(node_1, {
			get name() {
				return get(stat).art;
			},
			size: 32,
			glow: true
		});
		var text = only_child(sibling(node_1), true);
		reset(span);
		template_effect(() => set_text(text, get(stat).text));
		append($$anchor, span);
	});
	snippet(sibling(node, 2), () => $$props.left ?? noop);
	reset(div_1);
	var div_2 = sibling(div_1, 2);
	each(div_2, 21, () => get(lines), index, ($$anchor, line, at) => {
		var span_2 = root_2$1();
		let classes;
		var node_3 = child(span_2);
		var consequent = ($$anchor) => {
			append($$anchor, root_1$3());
		};
		if_block(node_3, ($$render) => {
			if (at) $$render(consequent);
		});
		Hint(sibling(node_3, 2), {
			get label() {
				return get(line).label;
			},
			get keys() {
				return get(line).keys;
			},
			get pad() {
				return get(line).pad;
			},
			get device() {
				return device();
			},
			get onpick() {
				return get(line).onpick;
			}
		});
		reset(span_2);
		template_effect(() => classes = set_class(span_2, 1, `item ${device() ?? ""}`, "svelte-zqjxyl", classes, {
			nokeys: !get(line).keys.length,
			nopad: !get(line).pad.length
		}));
		append($$anchor, span_2);
	});
	reset(div_2);
	reset(div);
	reset(footer);
	bind_this(footer, ($$value) => bar = $$value, () => bar);
	template_effect(() => set_style(footer, `--reach-left: ${get(reach).left ?? ""}px; --reach-right: ${get(reach).right ?? ""}px`));
	append($$anchor, footer);
	pop();
}
// src/HintBar.ce.svelte
function HintBar_ce($$anchor, $$props) {
	push($$props, true);
	let hints = prop($$props, "hints", 7), keys = prop($$props, "keys", 7), device = prop($$props, "device", 7), stats = prop($$props, "stats", 7);
	const host = $$props.$$host;
	const bound = /* @__PURE__ */ user_derived(() => ({
		...defaultKeys,
		...keys()
	}));
	const lines = /* @__PURE__ */ user_derived(() => hints()?.map((hint, index) => hint.live ? {
		...hint,
		onpick: () => picked(index)
	} : hint));
	user_effect(() => pressKeys(host, (event) => event.target.closest?.("button")));
	function picked(index) {
		host.dispatchEvent(new CustomEvent("pick", {
			detail: {
				index,
				hint: hints()[index]
			},
			bubbles: true
		}));
	}
	var $$exports = {
		get hints() {
			return hints();
		},
		set hints($$value) {
			hints($$value);
			flushSync();
		},
		get keys() {
			return keys();
		},
		set keys($$value) {
			keys($$value);
			flushSync();
		},
		get device() {
			return device();
		},
		set device($$value) {
			device($$value);
			flushSync();
		},
		get stats() {
			return stats();
		},
		set stats($$value) {
			stats($$value);
			flushSync();
		}
	};
	HintBar($$anchor, {
		get hints() {
			return get(lines);
		},
		get bound() {
			return get(bound);
		},
		get device() {
			return device();
		},
		get stats() {
			return stats();
		}
	});
	return pop($$exports);
}
customElements.define("ls-hint-bar", create_custom_element(HintBar_ce, {
	hints: { type: "Array" },
	keys: { type: "Object" },
	device: { type: "String" },
	stats: { type: "Array" }
}, [], [], void 0, early));
// src/Hint.ce.svelte
function Hint_ce($$anchor, $$props) {
	push($$props, true);
	let action = prop($$props, "action", 7), label = prop($$props, "label", 7), keys = prop($$props, "keys", 7), pad = prop($$props, "pad", 7), device = prop($$props, "device", 7), live = prop($$props, "live", 7);
	const host = $$props.$$host;
	const printed = /* @__PURE__ */ user_derived(() => Array.isArray(keys()) ? keys() : void 0);
	const caps = /* @__PURE__ */ user_derived(() => capsOf({
		action: action(),
		keys: get(printed),
		pad: pad()
	}, {
		...defaultKeys,
		...get(printed) ? {} : keys()
	}));
	user_effect(() => pressKeys(host, (event) => event.target.closest?.("button")));
	function picked() {
		host.dispatchEvent(new CustomEvent("pick", {
			detail: {},
			bubbles: true
		}));
	}
	var $$exports = {
		get action() {
			return action();
		},
		set action($$value) {
			action($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get keys() {
			return keys();
		},
		set keys($$value) {
			keys($$value);
			flushSync();
		},
		get pad() {
			return pad();
		},
		set pad($$value) {
			pad($$value);
			flushSync();
		},
		get device() {
			return device();
		},
		set device($$value) {
			device($$value);
			flushSync();
		},
		get live() {
			return live();
		},
		set live($$value) {
			live($$value);
			flushSync();
		}
	};
	{
		let $0 = /* @__PURE__ */ user_derived(() => live() ? picked : void 0);
		Hint($$anchor, {
			get label() {
				return label();
			},
			get keys() {
				return get(caps).keys;
			},
			get pad() {
				return get(caps).pad;
			},
			get device() {
				return device();
			},
			get onpick() {
				return get($0);
			}
		});
	}
	return pop($$exports);
}
customElements.define("ls-hint", create_custom_element(Hint_ce, {
	action: { type: "String" },
	label: { type: "String" },
	keys: { type: "Object" },
	pad: { type: "Array" },
	device: { type: "String" },
	live: { type: "Boolean" }
}, [], [], void 0, early));
// src/KeyCap.ce.svelte
function KeyCap_ce($$anchor, $$props) {
	push($$props, true);
	let label = prop($$props, "label", 7), pad = prop($$props, "pad", 7);
	var $$exports = {
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get pad() {
			return pad();
		},
		set pad($$value) {
			pad($$value);
			flushSync();
		}
	};
	KeyCap($$anchor, {
		get label() {
			return label();
		},
		get pad() {
			return pad();
		}
	});
	return pop($$exports);
}
customElements.define("ls-key-cap", create_custom_element(KeyCap_ce, {
	label: { type: "String" },
	pad: { type: "Boolean" }
}, [], [], void 0, early));
// src/Icon.ce.svelte
function Icon_ce($$anchor, $$props) {
	push($$props, true);
	let name = prop($$props, "name", 7), size = prop($$props, "size", 7);
	var $$exports = {
		get name() {
			return name();
		},
		set name($$value) {
			name($$value);
			flushSync();
		},
		get size() {
			return size();
		},
		set size($$value) {
			size($$value);
			flushSync();
		}
	};
	Icon($$anchor, {
		get name() {
			return name();
		},
		get size() {
			return size();
		}
	});
	return pop($$exports);
}
customElements.define("ls-icon", create_custom_element(Icon_ce, {
	name: { type: "String" },
	size: { type: "Number" }
}, [], [], void 0, early));
// ../ui/src/components/Segmented.svelte
var root$4 = /* @__PURE__ */ from_html(`<button data-part="segment" role="radio"><span class="word svelte-7qmh6v" data-part="word"> </span></button>`);
var root_1$2 = /* @__PURE__ */ from_html(`<div data-part="frame" role="radiogroup"></div>`);
function Segmented($$anchor, $$props) {
	push($$props, true);
	let options = prop($$props, "options", 19, () => []), value = prop($$props, "value", 15), selected = prop($$props, "selected", 3, false), disabled = prop($$props, "disabled", 3, false), label = prop($$props, "label", 3, "");
	const all = /* @__PURE__ */ user_derived(() => options().map((option) => typeof option === "object" ? option : {
		value: option,
		label: String(option)
	}));
	const at = /* @__PURE__ */ user_derived(() => get(all).findIndex((option) => option.value === value()));
	function choose(index) {
		if (disabled() || index < 0 || index >= get(all).length || index === get(at)) return;
		value(get(all)[index].value);
		$$props.onchange?.(value());
	}
	function nudge(by) {
		choose(get(at) < 0 ? 0 : get(at) + by);
	}
	var $$exports = { nudge };
	var div = root_1$2();
	let classes;
	each(div, 21, () => get(all), index, ($$anchor, option, index) => {
		var button = root$4();
		let classes_1;
		var text = only_child(child(button), true);
		reset(button);
		template_effect(() => {
			classes_1 = set_class(button, 1, "part svelte-7qmh6v", null, classes_1, { on: index === get(at) });
			set_attribute(button, "aria-checked", index === get(at));
			button.disabled = disabled();
			set_text(text, get(option).label);
		});
		delegated("click", button, () => choose(index));
		append($$anchor, button);
	});
	reset(div);
	template_effect(() => {
		classes = set_class(div, 1, "segmented svelte-7qmh6v", null, classes, {
			selected: selected(),
			disabled: disabled()
		});
		set_attribute(div, "aria-label", label());
		set_attribute(div, "aria-disabled", disabled());
	});
	append($$anchor, div);
	return pop($$exports);
}
delegate(["click"]);
// src/Segmented.ce.svelte
function Segmented_ce($$anchor, $$props) {
	push($$props, true);
	let options = prop($$props, "options", 7), value = prop($$props, "value", 7), selected = prop($$props, "selected", 7), disabled = prop($$props, "disabled", 7), label = prop($$props, "label", 7);
	const host = $$props.$$host;
	let inner;
	function nudge(by) {
		inner?.nudge(by);
	}
	user_effect(() => {
		host.querySelector("[role=radiogroup]")?.setAttribute("tabindex", disabled() ? "-1" : "0");
		options();
		for (const part of host.querySelectorAll("[role=radiogroup] > button")) part.tabIndex = -1;
	});
	user_effect(() => {
		const down = (event) => {
			if (disabled() || event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
			event.preventDefault();
			event.stopPropagation();
			inner?.nudge(event.key === "ArrowLeft" ? -1 : 1);
		};
		host.addEventListener("keydown", down);
		return () => host.removeEventListener("keydown", down);
	});
	function changed(next) {
		value(next);
		host.dispatchEvent(new CustomEvent("change", {
			detail: { value: next },
			bubbles: true
		}));
	}
	var $$exports = {
		nudge,
		get options() {
			return options();
		},
		set options($$value) {
			options($$value);
			flushSync();
		},
		get value() {
			return value();
		},
		set value($$value) {
			value($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
			flushSync();
		},
		get disabled() {
			return disabled();
		},
		set disabled($$value) {
			disabled($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		}
	};
	bind_this(Segmented($$anchor, {
		get options() {
			return options();
		},
		get value() {
			return value();
		},
		get selected() {
			return selected();
		},
		get disabled() {
			return disabled();
		},
		get label() {
			return label();
		},
		onchange: changed
	}), ($$value) => inner = $$value, () => inner);
	return pop($$exports);
}
customElements.define("ls-segmented", create_custom_element(Segmented_ce, {
	options: { type: "Array" },
	value: {
		reflect: true,
		type: "String"
	},
	selected: { type: "Boolean" },
	disabled: { type: "Boolean" },
	label: { type: "String" }
}, [], ["nudge"], void 0, early));
// ../ui/src/components/Toast.svelte
var root$3 = /* @__PURE__ */ from_html(`<div class="place svelte-1d7zmzi"><div data-part="frame" role="status"><span class="mark svelte-1d7zmzi" data-part="mark"></span> <span class="text" data-part="text"> </span></div></div>`);
function Toast($$anchor, $$props) {
	push($$props, true);
	let text = prop($$props, "text", 3, ""), tone = prop($$props, "tone", 3, "plain"), open = prop($$props, "open", 15, true), duration = prop($$props, "duration", 3, 3e3);
	let up = /* @__PURE__ */ state(false);
	let leaving = /* @__PURE__ */ state(false);
	let timer;
	user_effect(() => {
		clearTimeout(timer);
		if (open()) {
			set(up, true);
			set(leaving, false);
		} else if (get(up)) {
			set(leaving, true);
			timer = setTimeout(() => {
				set(up, false);
				set(leaving, false);
			}, 180);
		}
		return () => clearTimeout(timer);
	});
	user_effect(() => {
		if (!open()) return;
		text();
		const wait = setTimeout(() => {
			open(false);
			$$props.onclose?.();
		}, duration());
		return () => clearTimeout(wait);
	});
	var fragment = comment();
	var node = first_child(fragment);
	var consequent = ($$anchor) => {
		var div = root$3();
		var div_1 = child(div);
		let classes;
		var text_1 = only_child(sibling(child(div_1), 2), true);
		reset(div_1);
		reset(div);
		template_effect(() => {
			classes = set_class(div_1, 1, `toast ${tone() ?? ""}`, "svelte-1d7zmzi", classes, { leaving: get(leaving) });
			set_text(text_1, text());
		});
		append($$anchor, div);
	};
	if_block(node, ($$render) => {
		if (get(up)) $$render(consequent);
	});
	append($$anchor, fragment);
	pop();
}
// src/Toast.ce.svelte
function Toast_ce($$anchor, $$props) {
	push($$props, true);
	let text = prop($$props, "text", 7), tone = prop($$props, "tone", 7), open = prop($$props, "open", 7), duration = prop($$props, "duration", 7);
	const host = $$props.$$host;
	function closed() {
		open(false);
		host.dispatchEvent(new CustomEvent("close", {
			detail: {},
			bubbles: true
		}));
	}
	var $$exports = {
		get text() {
			return text();
		},
		set text($$value) {
			text($$value);
			flushSync();
		},
		get tone() {
			return tone();
		},
		set tone($$value) {
			tone($$value);
			flushSync();
		},
		get open() {
			return open();
		},
		set open($$value) {
			open($$value);
			flushSync();
		},
		get duration() {
			return duration();
		},
		set duration($$value) {
			duration($$value);
			flushSync();
		}
	};
	{
		let $0 = /* @__PURE__ */ user_derived(() => flag(open()));
		Toast($$anchor, {
			get text() {
				return text();
			},
			get tone() {
				return tone();
			},
			get open() {
				return get($0);
			},
			get duration() {
				return duration();
			},
			onclose: closed
		});
	}
	return pop($$exports);
}
customElements.define("ls-toast", create_custom_element(Toast_ce, {
	text: { type: "String" },
	tone: { type: "String" },
	open: {
		reflect: true,
		type: "String"
	},
	duration: { type: "Number" }
}, [], [], void 0, early));
// ../ui/src/components/Chip.svelte
var root$2 = /* @__PURE__ */ from_html(`<span data-part="frame"><!> <span class="label" data-part="label"> </span></span>`);
function Chip($$anchor, $$props) {
	let label = prop($$props, "label", 3, ""), icon = prop($$props, "icon", 3, ""), tone = prop($$props, "tone", 3, "plain"), selected = prop($$props, "selected", 3, false);
	var span = root$2();
	let classes;
	var node = child(span);
	var consequent = ($$anchor) => {
		Icon($$anchor, {
			get name() {
				return icon();
			},
			size: 15
		});
	};
	if_block(node, ($$render) => {
		if (icon()) $$render(consequent);
	});
	var text = only_child(sibling(node, 2), true);
	reset(span);
	template_effect(() => {
		classes = set_class(span, 1, `chip ${tone() ?? ""}`, "svelte-10txxnp", classes, { selected: selected() });
		set_text(text, label());
	});
	append($$anchor, span);
}
// src/Chip.ce.svelte
function Chip_ce($$anchor, $$props) {
	push($$props, true);
	let label = prop($$props, "label", 7), icon = prop($$props, "icon", 7), tone = prop($$props, "tone", 7), selected = prop($$props, "selected", 7);
	var $$exports = {
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get icon() {
			return icon();
		},
		set icon($$value) {
			icon($$value);
			flushSync();
		},
		get tone() {
			return tone();
		},
		set tone($$value) {
			tone($$value);
			flushSync();
		},
		get selected() {
			return selected();
		},
		set selected($$value) {
			selected($$value);
			flushSync();
		}
	};
	Chip($$anchor, {
		get label() {
			return label();
		},
		get icon() {
			return icon();
		},
		get tone() {
			return tone();
		},
		get selected() {
			return selected();
		}
	});
	return pop($$exports);
}
customElements.define("ls-chip", create_custom_element(Chip_ce, {
	label: { type: "String" },
	icon: { type: "String" },
	tone: { type: "String" },
	selected: { type: "Boolean" }
}, [], [], void 0, early));
// ../ui/src/components/Pips.svelte
var root$1 = /* @__PURE__ */ from_html(`<span data-part="pip"></span>`);
var root_1$1 = /* @__PURE__ */ from_html(`<span role="meter" aria-valuemin="0"></span>`);
function Pips($$anchor, $$props) {
	let value = prop($$props, "value", 3, 0), max = prop($$props, "max", 3, 5), tone = prop($$props, "tone", 3, "ice"), label = prop($$props, "label", 3, "");
	const count = /* @__PURE__ */ user_derived(() => Math.max(0, Math.floor(max()) || 0));
	const lit = /* @__PURE__ */ user_derived(() => Math.min(get(count), Math.max(0, Math.round(value()) || 0)));
	var span = root_1$1();
	each(span, 21, () => ({ length: get(count) }), index, ($$anchor, _, at) => {
		var span_1 = root$1();
		let classes;
		template_effect(() => classes = set_class(span_1, 1, "pip svelte-1bjca8p", null, classes, { lit: at < get(lit) }));
		append($$anchor, span_1);
	});
	reset(span);
	template_effect(() => {
		set_class(span, 1, `pips ${tone() ?? ""}`, "svelte-1bjca8p");
		set_attribute(span, "aria-label", label() || void 0);
		set_attribute(span, "aria-valuemax", get(count));
		set_attribute(span, "aria-valuenow", get(lit));
	});
	append($$anchor, span);
}
// src/Pips.ce.svelte
function Pips_ce($$anchor, $$props) {
	push($$props, true);
	let value = prop($$props, "value", 7), max = prop($$props, "max", 7), tone = prop($$props, "tone", 7), label = prop($$props, "label", 7);
	var $$exports = {
		get value() {
			return value();
		},
		set value($$value) {
			value($$value);
			flushSync();
		},
		get max() {
			return max();
		},
		set max($$value) {
			max($$value);
			flushSync();
		},
		get tone() {
			return tone();
		},
		set tone($$value) {
			tone($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		}
	};
	Pips($$anchor, {
		get value() {
			return value();
		},
		get max() {
			return max();
		},
		get tone() {
			return tone();
		},
		get label() {
			return label();
		}
	});
	return pop($$exports);
}
customElements.define("ls-pips", create_custom_element(Pips_ce, {
	value: { type: "Number" },
	max: { type: "Number" },
	tone: { type: "String" },
	label: { type: "String" }
}, [], [], void 0, early));
// ../ui/src/components/RingGauge.svelte
var root = /* @__PURE__ */ from_svg(`<g><rect class="tip svelte-19x96q4" data-part="tip" y="46" width="8" height="8"></rect></g>`);
var root_1 = /* @__PURE__ */ from_html(`<span class="text svelte-19x96q4" data-part="text"> </span>`);
var root_2 = /* @__PURE__ */ from_html(`<span class="label svelte-19x96q4" data-part="label"> </span>`);
var root_3 = /* @__PURE__ */ from_html(`<div role="meter" aria-valuemin="0"><div class="dial svelte-19x96q4"><svg viewBox="0 0 100 100" aria-hidden="true" class="svelte-19x96q4"><circle class="face svelte-19x96q4" data-part="face" cx="50" cy="50" r="36"></circle><circle class="groove svelte-19x96q4" data-part="track" cx="50" cy="50"></circle><g transform="rotate(-90 50 50)"><circle class="band svelte-19x96q4" data-part="band" cx="50" cy="50"></circle><circle class="arc svelte-19x96q4" data-part="arc" cx="50" cy="50"></circle></g><!></svg> <!></div> <!></div>`);
function RingGauge($$anchor, $$props) {
	let value = prop($$props, "value", 3, 0), max = prop($$props, "max", 3, 100), label = prop($$props, "label", 3, ""), text = prop($$props, "text", 3, ""), tone = prop($$props, "tone", 3, "ice"), size = prop($$props, "size", 3, 64);
	const radius = 42;
	const whole = 2 * Math.PI * radius;
	const part = /* @__PURE__ */ user_derived(() => max() > 0 ? Math.min(1, Math.max(0, value() / max())) : 0);
	var div = root_3();
	var div_1 = child(div);
	let styles;
	var svg = child(div_1);
	var circle = sibling(child(svg));
	set_attribute(circle, "r", radius);
	var g = sibling(circle);
	var circle_1 = child(g);
	set_attribute(circle_1, "r", radius);
	set_attribute(circle_1, "stroke-dasharray", whole);
	var circle_2 = sibling(circle_1);
	set_attribute(circle_2, "r", radius);
	set_attribute(circle_2, "stroke-dasharray", whole);
	reset(g);
	var node = sibling(g);
	var consequent = ($$anchor) => {
		var g_1 = root();
		var rect = child(g_1);
		set_attribute(rect, "x", 88);
		set_attribute(rect, "transform", "rotate(45 92 50)");
		reset(g_1);
		template_effect(() => set_attribute(g_1, "transform", `rotate(${get(part) * 360 - 90} 50 50)`));
		append($$anchor, g_1);
	};
	if_block(node, ($$render) => {
		if (get(part) > 0) $$render(consequent);
	});
	reset(svg);
	var node_1 = sibling(svg, 2);
	var consequent_1 = ($$anchor) => {
		var span = root_1();
		let styles_1;
		var text_1 = only_child(span, true);
		template_effect(() => {
			styles_1 = set_style(span, "", styles_1, { "font-size": `calc(var(--u) * ${size() * .27})` });
			set_text(text_1, text());
		});
		append($$anchor, span);
	};
	if_block(node_1, ($$render) => {
		if (text()) $$render(consequent_1);
	});
	reset(div_1);
	var node_2 = sibling(div_1, 2);
	var consequent_2 = ($$anchor) => {
		var span_1 = root_2();
		var text_2 = only_child(span_1, true);
		template_effect(() => set_text(text_2, label()));
		append($$anchor, span_1);
	};
	if_block(node_2, ($$render) => {
		if (label()) $$render(consequent_2);
	});
	reset(div);
	template_effect(() => {
		set_class(div, 1, `ring ${tone() ?? ""}`, "svelte-19x96q4");
		set_attribute(div, "aria-label", label() || void 0);
		set_attribute(div, "aria-valuemax", max());
		set_attribute(div, "aria-valuenow", value());
		styles = set_style(div_1, "", styles, {
			width: `calc(var(--u) * ${size() ?? ""})`,
			height: `calc(var(--u) * ${size() ?? ""})`
		});
		set_attribute(circle_1, "stroke-dashoffset", whole * (1 - get(part)));
		set_attribute(circle_2, "stroke-dashoffset", whole * (1 - get(part)));
	});
	append($$anchor, div);
}
// src/RingGauge.ce.svelte
function RingGauge_ce($$anchor, $$props) {
	push($$props, true);
	let value = prop($$props, "value", 7), max = prop($$props, "max", 7), label = prop($$props, "label", 7), text = prop($$props, "text", 7), tone = prop($$props, "tone", 7), size = prop($$props, "size", 7);
	var $$exports = {
		get value() {
			return value();
		},
		set value($$value) {
			value($$value);
			flushSync();
		},
		get max() {
			return max();
		},
		set max($$value) {
			max($$value);
			flushSync();
		},
		get label() {
			return label();
		},
		set label($$value) {
			label($$value);
			flushSync();
		},
		get text() {
			return text();
		},
		set text($$value) {
			text($$value);
			flushSync();
		},
		get tone() {
			return tone();
		},
		set tone($$value) {
			tone($$value);
			flushSync();
		},
		get size() {
			return size();
		},
		set size($$value) {
			size($$value);
			flushSync();
		}
	};
	RingGauge($$anchor, {
		get value() {
			return value();
		},
		get max() {
			return max();
		},
		get label() {
			return label();
		},
		get text() {
			return text();
		},
		get tone() {
			return tone();
		},
		get size() {
			return size();
		}
	});
	return pop($$exports);
}
customElements.define("ls-ring-gauge", create_custom_element(RingGauge_ce, {
	value: { type: "Number" },
	max: { type: "Number" },
	label: { type: "String" },
	text: { type: "String" },
	tone: { type: "String" },
	size: { type: "Number" }
}, [], [], void 0, early));
// src/themes.js
var themes = [
	{
		id: "skyrim",
		label: "Lodestar"
	},
	{
		id: "regal",
		label: "Regal"
	},
	{
		id: "obsidian",
		label: "Obsidian"
	},
	{
		id: "frost",
		label: "Frost"
	},
	{
		id: "ostim",
		label: "OStim"
	}
];
if (typeof window !== "undefined") window.__lodestarKitThemes = themes;
// src/theme.svelte.js
var theme = proxy({
	id: "skyrim",
	fromLodestar: false
});
function lodestarTheme(id, { fromLodestar = false, scale } = {}) {
	if (!themes.some((known) => known.id === id)) return false;
	document.documentElement.dataset.theme = id;
	theme.id = id;
	theme.fromLodestar = fromLodestar;
	if (Number.isFinite(scale) && scale > 0) document.documentElement.style.setProperty("--ls-scale", String(scale));
	return true;
}
if (typeof window !== "undefined") window.lodestarTheme = lodestarTheme;
// src/ThemeSelect.ce.svelte
function ThemeSelect_ce($$anchor, $$props) {
	push($$props, true);
	let value = prop($$props, "value", 7);
	const host = $$props.$$host;
	let inner;
	const list = themes.map((one) => ({
		value: one.id,
		label: one.label
	}));
	const follows = [{
		value: "lodestar",
		label: "Follows Lodestar"
	}];
	const options = /* @__PURE__ */ user_derived(() => theme.fromLodestar ? follows : list);
	const shown = /* @__PURE__ */ user_derived(() => theme.fromLodestar ? "lodestar" : theme.id);
	user_effect(() => {
		value(theme.id);
	});
	user_effect(() => {
		host.style.display = list.length === 1 ? "none" : "";
	});
	user_effect(() => {
		get(options);
		host.querySelector("[role=group]")?.setAttribute("tabindex", theme.fromLodestar ? "-1" : "0");
		for (const step of host.querySelectorAll("[role=group] > button")) step.tabIndex = -1;
	});
	user_effect(() => {
		const down = (event) => {
			if (theme.fromLodestar || event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
			event.preventDefault();
			event.stopPropagation();
			inner?.nudge(event.key === "ArrowLeft" ? -1 : 1);
		};
		host.addEventListener("keydown", down);
		return () => host.removeEventListener("keydown", down);
	});
	function changed(next) {
		if (!lodestarTheme(next)) return;
		host.dispatchEvent(new CustomEvent("change", {
			detail: { theme: next },
			bubbles: true
		}));
	}
	var $$exports = {
		get value() {
			return value();
		},
		set value($$value) {
			value($$value);
			flushSync();
		}
	};
	bind_this(Choice($$anchor, {
		get options() {
			return get(options);
		},
		get value() {
			return get(shown);
		},
		get disabled() {
			return theme.fromLodestar;
		},
		label: "Theme",
		onchange: changed
	}), ($$value) => inner = $$value, () => inner);
	return pop($$exports);
}
customElements.define("ls-theme-select", create_custom_element(ThemeSelect_ce, { value: {
	reflect: true,
	type: "String"
} }, [], [], void 0, early));
// src/elements.js
setArtBase(new URL(
	/* @vite-ignore */
	"./",
	import.meta.url
).href);
