"use strict";
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // node_modules/.pnpm/react@19.3.1/node_modules/react/cjs/react.development.js
  var require_react_development = __commonJS({
    "node_modules/.pnpm/react@19.3.1/node_modules/react/cjs/react.development.js"(exports, module) {
      "use strict";
      (function() {
        function defineDeprecationWarning(methodName, info) {
          Object.defineProperty(Component.prototype, methodName, {
            get: function() {
              console.warn(
                "%s(...) is deprecated in plain JavaScript React classes. %s",
                info[0],
                info[1]
              );
            }
          });
        }
        function getIteratorFn(maybeIterable) {
          if (null === maybeIterable || "object" !== typeof maybeIterable)
            return null;
          maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
          return "function" === typeof maybeIterable ? maybeIterable : null;
        }
        function warnNoop(publicInstance, callerName) {
          publicInstance = (publicInstance = publicInstance.constructor) && (publicInstance.displayName || publicInstance.name) || "ReactClass";
          var warningKey = publicInstance + "." + callerName;
          didWarnStateUpdateForUnmountedComponent[warningKey] || (console.error(
            "Can't call %s on a component that is not yet mounted. This is a no-op, but it might indicate a bug in your application. Instead, assign to `this.state` directly or define a `state = {};` class property with the desired state in the %s component.",
            callerName,
            publicInstance
          ), didWarnStateUpdateForUnmountedComponent[warningKey] = true);
        }
        function Component(props, context, updater) {
          this.props = props;
          this.context = context;
          this.refs = emptyObject;
          this.updater = updater || ReactNoopUpdateQueue;
        }
        function ComponentDummy() {
        }
        function PureComponent(props, context, updater) {
          this.props = props;
          this.context = context;
          this.refs = emptyObject;
          this.updater = updater || ReactNoopUpdateQueue;
        }
        function noop() {
        }
        function testStringCoercion(value) {
          return "" + value;
        }
        function checkKeyStringCoercion(value) {
          try {
            testStringCoercion(value);
            var JSCompiler_inline_result = false;
          } catch (e) {
            JSCompiler_inline_result = true;
          }
          if (JSCompiler_inline_result) {
            JSCompiler_inline_result = console;
            var JSCompiler_temp_const = JSCompiler_inline_result.error;
            var JSCompiler_inline_result$jscomp$0 = "function" === typeof Symbol && Symbol.toStringTag && value[Symbol.toStringTag] || value.constructor.name || "Object";
            JSCompiler_temp_const.call(
              JSCompiler_inline_result,
              "The provided key is an unsupported type %s. This value must be coerced to a string before using it here.",
              JSCompiler_inline_result$jscomp$0
            );
            return testStringCoercion(value);
          }
        }
        function getComponentNameFromType(type) {
          if (null == type) return null;
          if ("function" === typeof type)
            return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
          if ("string" === typeof type) return type;
          switch (type) {
            case REACT_FRAGMENT_TYPE:
              return "Fragment";
            case REACT_PROFILER_TYPE:
              return "Profiler";
            case REACT_STRICT_MODE_TYPE:
              return "StrictMode";
            case REACT_SUSPENSE_TYPE:
              return "Suspense";
            case REACT_SUSPENSE_LIST_TYPE:
              return "SuspenseList";
            case REACT_ACTIVITY_TYPE:
              return "Activity";
            case REACT_VIEW_TRANSITION_TYPE:
              return "ViewTransition";
          }
          if ("object" === typeof type)
            switch ("number" === typeof type.tag && console.error(
              "Received an unexpected object in getComponentNameFromType(). This is likely a bug in React. Please file an issue."
            ), type.$$typeof) {
              case REACT_PORTAL_TYPE:
                return "Portal";
              case REACT_CONTEXT_TYPE:
                return type.displayName || "Context";
              case REACT_CONSUMER_TYPE:
                return (type._context.displayName || "Context") + ".Consumer";
              case REACT_FORWARD_REF_TYPE:
                var innerType = type.render;
                type = type.displayName;
                type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
                return type;
              case REACT_MEMO_TYPE:
                return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
              case REACT_LAZY_TYPE:
                innerType = type._payload;
                type = type._init;
                try {
                  return getComponentNameFromType(type(innerType));
                } catch (x) {
                }
            }
          return null;
        }
        function getTaskName(type) {
          if (type === REACT_FRAGMENT_TYPE) return "<>";
          if ("object" === typeof type && null !== type && type.$$typeof === REACT_LAZY_TYPE)
            return "<...>";
          try {
            var name = getComponentNameFromType(type);
            return name ? "<" + name + ">" : "<...>";
          } catch (x) {
            return "<...>";
          }
        }
        function getOwner() {
          var dispatcher = ReactSharedInternals.A;
          return null === dispatcher ? null : dispatcher.getOwner();
        }
        function UnknownOwner() {
          return Error("react-stack-top-frame");
        }
        function hasValidKey(config) {
          if (hasOwnProperty.call(config, "key")) {
            var getter = Object.getOwnPropertyDescriptor(config, "key").get;
            if (getter && getter.isReactWarning) return false;
          }
          return void 0 !== config.key;
        }
        function defineKeyPropWarningGetter(props, displayName) {
          function warnAboutAccessingKey() {
            specialPropKeyWarningShown || (specialPropKeyWarningShown = true, console.error(
              "%s: `key` is not a prop. Trying to access it will result in `undefined` being returned. If you need to access the same value within the child component, you should pass it as a different prop. (https://react.dev/link/special-props)",
              displayName
            ));
          }
          warnAboutAccessingKey.isReactWarning = true;
          Object.defineProperty(props, "key", {
            get: warnAboutAccessingKey,
            configurable: true
          });
        }
        function elementRefGetterWithDeprecationWarning() {
          var componentName = getComponentNameFromType(this.type);
          didWarnAboutElementRef[componentName] || (didWarnAboutElementRef[componentName] = true, console.error(
            "Accessing element.ref was removed in React 19. ref is now a regular prop. It will be removed from the JSX Element type in a future release."
          ));
          componentName = this.props.ref;
          return void 0 !== componentName ? componentName : null;
        }
        function ReactElement(type, key, props, owner, debugStack, debugTask) {
          var refProp = props.ref;
          type = {
            $$typeof: REACT_ELEMENT_TYPE,
            type,
            key,
            props,
            _owner: owner
          };
          null !== (void 0 !== refProp ? refProp : null) ? Object.defineProperty(type, "ref", {
            enumerable: false,
            get: elementRefGetterWithDeprecationWarning
          }) : Object.defineProperty(type, "ref", { enumerable: false, value: null });
          type._store = {};
          Object.defineProperty(type._store, "validated", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: 0
          });
          Object.defineProperty(type, "_debugInfo", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: null
          });
          Object.defineProperty(type, "_debugStack", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: debugStack
          });
          Object.defineProperty(type, "_debugTask", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: debugTask
          });
          Object.freeze && (Object.freeze(type.props), Object.freeze(type));
          return type;
        }
        function cloneAndReplaceKey(oldElement, newKey) {
          newKey = ReactElement(
            oldElement.type,
            newKey,
            oldElement.props,
            oldElement._owner,
            oldElement._debugStack,
            oldElement._debugTask
          );
          oldElement._store && (newKey._store.validated = oldElement._store.validated);
          return newKey;
        }
        function validateChildKeys(node) {
          isValidElement(node) ? node._store && (node._store.validated = 1) : "object" === typeof node && null !== node && node.$$typeof === REACT_LAZY_TYPE && ("fulfilled" === node._payload.status ? isValidElement(node._payload.value) && node._payload.value._store && (node._payload.value._store.validated = 1) : node._store && (node._store.validated = 1));
        }
        function isValidElement(object) {
          return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
        }
        function escape(key) {
          var escaperLookup = { "=": "=0", ":": "=2" };
          return "$" + key.replace(/[=:]/g, function(match) {
            return escaperLookup[match];
          });
        }
        function getElementKey(element, index) {
          return "object" === typeof element && null !== element && null != element.key ? (checkKeyStringCoercion(element.key), escape("" + element.key)) : index.toString(36);
        }
        function resolveThenable(thenable) {
          switch (thenable.status) {
            case "fulfilled":
              return thenable.value;
            case "rejected":
              throw thenable.reason;
            default:
              switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(
                function(fulfilledValue) {
                  "pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
                },
                function(error) {
                  "pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
                }
              )), thenable.status) {
                case "fulfilled":
                  return thenable.value;
                case "rejected":
                  throw thenable.reason;
              }
          }
          throw thenable;
        }
        function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
          var type = typeof children;
          if ("undefined" === type || "boolean" === type) children = null;
          var invokeCallback = false;
          if (null === children) invokeCallback = true;
          else
            switch (type) {
              case "bigint":
              case "string":
              case "number":
                invokeCallback = true;
                break;
              case "object":
                switch (children.$$typeof) {
                  case REACT_ELEMENT_TYPE:
                  case REACT_PORTAL_TYPE:
                    invokeCallback = true;
                    break;
                  case REACT_LAZY_TYPE:
                    return invokeCallback = children._init, mapIntoArray(
                      invokeCallback(children._payload),
                      array,
                      escapedPrefix,
                      nameSoFar,
                      callback
                    );
                }
            }
          if (invokeCallback) {
            invokeCallback = children;
            callback = callback(invokeCallback);
            var childKey = "" === nameSoFar ? "." + getElementKey(invokeCallback, 0) : nameSoFar;
            isArrayImpl(callback) ? (escapedPrefix = "", null != childKey && (escapedPrefix = childKey.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
              return c;
            })) : null != callback && (isValidElement(callback) && (null != callback.key && (invokeCallback && invokeCallback.key === callback.key || checkKeyStringCoercion(callback.key)), escapedPrefix = cloneAndReplaceKey(
              callback,
              escapedPrefix + (null == callback.key || invokeCallback && invokeCallback.key === callback.key ? "" : ("" + callback.key).replace(
                userProvidedKeyEscapeRegex,
                "$&/"
              ) + "/") + childKey
            ), "" !== nameSoFar && null != invokeCallback && isValidElement(invokeCallback) && null == invokeCallback.key && invokeCallback._store && !invokeCallback._store.validated && (escapedPrefix._store.validated = 2), callback = escapedPrefix), array.push(callback));
            return 1;
          }
          invokeCallback = 0;
          childKey = "" === nameSoFar ? "." : nameSoFar + ":";
          if (isArrayImpl(children))
            for (var i = 0; i < children.length; i++)
              nameSoFar = children[i], type = childKey + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(
                nameSoFar,
                array,
                escapedPrefix,
                type,
                callback
              );
          else if (i = getIteratorFn(children), "function" === typeof i)
            for (i === children.entries && (didWarnAboutMaps || console.warn(
              "Using Maps as children is not supported. Use an array of keyed ReactElements instead."
            ), didWarnAboutMaps = true), children = i.call(children), i = 0; !(nameSoFar = children.next()).done; )
              nameSoFar = nameSoFar.value, type = childKey + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(
                nameSoFar,
                array,
                escapedPrefix,
                type,
                callback
              );
          else if ("object" === type) {
            if ("function" === typeof children.then)
              return mapIntoArray(
                resolveThenable(children),
                array,
                escapedPrefix,
                nameSoFar,
                callback
              );
            array = String(children);
            throw Error(
              "Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead."
            );
          }
          return invokeCallback;
        }
        function mapChildren(children, func, context) {
          if (null == children) return children;
          var result = [], count = 0;
          mapIntoArray(children, result, "", "", function(child) {
            return func.call(context, child, count++);
          });
          return result;
        }
        function lazyInitializer(payload) {
          if (-1 === payload._status) {
            var resolveDebugValue = null, rejectDebugValue = null, ioInfo = payload._ioInfo;
            null != ioInfo && (ioInfo.start = ioInfo.end = performance.now(), ioInfo.value = new Promise(function(resolve, reject) {
              resolveDebugValue = resolve;
              rejectDebugValue = reject;
            }));
            ioInfo = payload._result;
            var thenable = ioInfo();
            thenable.then(
              function(moduleObject) {
                if (0 === payload._status || -1 === payload._status) {
                  payload._status = 1;
                  payload._result = moduleObject;
                  var _ioInfo = payload._ioInfo;
                  if (null != _ioInfo) {
                    _ioInfo.end = performance.now();
                    var debugValue = null == moduleObject ? void 0 : moduleObject.default;
                    resolveDebugValue(debugValue);
                    _ioInfo.value.status = "fulfilled";
                    _ioInfo.value.value = debugValue;
                  }
                  void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
                }
              },
              function(error) {
                if (0 === payload._status || -1 === payload._status) {
                  payload._status = 2;
                  payload._result = error;
                  var _ioInfo2 = payload._ioInfo;
                  null != _ioInfo2 && (_ioInfo2.end = performance.now(), _ioInfo2.value.then(noop, noop), rejectDebugValue(error), _ioInfo2.value.status = "rejected", _ioInfo2.value.reason = error);
                  void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
                }
              }
            );
            ioInfo = payload._ioInfo;
            if (null != ioInfo) {
              var displayName = thenable.displayName;
              "string" === typeof displayName && (ioInfo.name = displayName);
            }
            -1 === payload._status && (payload._status = 0, payload._result = thenable);
          }
          if (1 === payload._status)
            return ioInfo = payload._result, void 0 === ioInfo && console.error(
              "lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))\n\nDid you accidentally put curly braces around the import?",
              ioInfo
            ), "default" in ioInfo || console.error(
              "lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))",
              ioInfo
            ), ioInfo.default;
          throw payload._result;
        }
        function resolveDispatcher() {
          var dispatcher = ReactSharedInternals.H;
          null === dispatcher && console.error(
            "Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for one of the following reasons:\n1. You might have mismatching versions of React and the renderer (such as React DOM)\n2. You might be breaking the Rules of Hooks\n3. You might have more than one copy of React in the same app\nSee https://react.dev/link/invalid-hook-call for tips about how to debug and fix this problem."
          );
          return dispatcher;
        }
        function releaseAsyncTransition() {
          ReactSharedInternals.asyncTransitions--;
        }
        function startTransition(scope) {
          var prevTransition = ReactSharedInternals.T, currentTransition = {};
          currentTransition.types = null !== prevTransition ? prevTransition.types : null;
          currentTransition._updatedFibers = /* @__PURE__ */ new Set();
          ReactSharedInternals.T = currentTransition;
          try {
            var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
            null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
            "object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && (ReactSharedInternals.asyncTransitions++, returnValue.then(releaseAsyncTransition, releaseAsyncTransition), returnValue.then(noop, reportGlobalError));
          } catch (error) {
            reportGlobalError(error);
          } finally {
            null === prevTransition && currentTransition._updatedFibers && (scope = currentTransition._updatedFibers.size, currentTransition._updatedFibers.clear(), 10 < scope && console.warn(
              "Detected a large number of updates inside startTransition. If this is due to a subscription please re-write it to use React provided hooks. Otherwise concurrent mode guarantees are off the table."
            )), null !== prevTransition && null !== currentTransition.types && (null !== prevTransition.types && prevTransition.types !== currentTransition.types && console.error(
              "We expected inner Transitions to have transferred the outer types set and that you cannot add to the outer Transition while inside the inner.This is a bug in React."
            ), prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
          }
        }
        function addTransitionType(type) {
          var transition = ReactSharedInternals.T;
          if (null !== transition) {
            var transitionTypes = transition.types;
            null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
          } else
            0 === ReactSharedInternals.asyncTransitions && console.error(
              "addTransitionType can only be called inside a `startTransition()` callback. It must be associated with a specific Transition."
            ), startTransition(addTransitionType.bind(null, type));
        }
        function enqueueTask(task) {
          if (null === enqueueTaskImpl)
            try {
              var requireString = ("require" + Math.random()).slice(0, 7);
              enqueueTaskImpl = (module && module[requireString]).call(
                module,
                "timers"
              ).setImmediate;
            } catch (_err) {
              enqueueTaskImpl = function(callback) {
                false === didWarnAboutMessageChannel && (didWarnAboutMessageChannel = true, "undefined" === typeof MessageChannel && console.error(
                  "This browser does not have a MessageChannel implementation, so enqueuing tasks via await act(async () => ...) will fail. Please file an issue at https://github.com/facebook/react/issues if you encounter this warning."
                ));
                var channel = new MessageChannel();
                channel.port1.onmessage = callback;
                channel.port2.postMessage(void 0);
              };
            }
          return enqueueTaskImpl(task);
        }
        function aggregateErrors(errors) {
          return 1 < errors.length && "function" === typeof AggregateError ? new AggregateError(errors) : errors[0];
        }
        function popActScope(prevActQueue, prevActScopeDepth) {
          prevActScopeDepth !== actScopeDepth - 1 && console.error(
            "You seem to have overlapping act() calls, this is not supported. Be sure to await previous act() calls before making a new one. "
          );
          actScopeDepth = prevActScopeDepth;
        }
        function recursivelyFlushAsyncActWork(returnValue, resolve, reject) {
          var queue = ReactSharedInternals.actQueue;
          if (null !== queue)
            if (0 !== queue.length)
              try {
                flushActQueue(queue);
                enqueueTask(function() {
                  return recursivelyFlushAsyncActWork(returnValue, resolve, reject);
                });
                return;
              } catch (error) {
                ReactSharedInternals.thrownErrors.push(error);
              }
            else ReactSharedInternals.actQueue = null;
          0 < ReactSharedInternals.thrownErrors.length ? (queue = aggregateErrors(ReactSharedInternals.thrownErrors), ReactSharedInternals.thrownErrors.length = 0, reject(queue)) : resolve(returnValue);
        }
        function flushActQueue(queue) {
          if (!isFlushing) {
            isFlushing = true;
            var i = 0;
            try {
              for (; i < queue.length; i++) {
                var callback = queue[i];
                do {
                  ReactSharedInternals.didUsePromise = false;
                  var continuation = callback(false);
                  if (null !== continuation) {
                    if (ReactSharedInternals.didUsePromise) {
                      queue[i] = callback;
                      queue.splice(0, i);
                      return;
                    }
                    callback = continuation;
                  } else break;
                } while (1);
              }
              queue.length = 0;
            } catch (error) {
              queue.splice(0, i + 1), ReactSharedInternals.thrownErrors.push(error);
            } finally {
              isFlushing = false;
            }
          }
        }
        "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(Error());
        var REACT_ELEMENT_TYPE = /* @__PURE__ */ Symbol.for("react.transitional.element"), REACT_PORTAL_TYPE = /* @__PURE__ */ Symbol.for("react.portal"), REACT_FRAGMENT_TYPE = /* @__PURE__ */ Symbol.for("react.fragment"), REACT_STRICT_MODE_TYPE = /* @__PURE__ */ Symbol.for("react.strict_mode"), REACT_PROFILER_TYPE = /* @__PURE__ */ Symbol.for("react.profiler"), REACT_CONSUMER_TYPE = /* @__PURE__ */ Symbol.for("react.consumer"), REACT_CONTEXT_TYPE = /* @__PURE__ */ Symbol.for("react.context"), REACT_FORWARD_REF_TYPE = /* @__PURE__ */ Symbol.for("react.forward_ref"), REACT_SUSPENSE_TYPE = /* @__PURE__ */ Symbol.for("react.suspense"), REACT_SUSPENSE_LIST_TYPE = /* @__PURE__ */ Symbol.for("react.suspense_list"), REACT_MEMO_TYPE = /* @__PURE__ */ Symbol.for("react.memo"), REACT_LAZY_TYPE = /* @__PURE__ */ Symbol.for("react.lazy"), REACT_ACTIVITY_TYPE = /* @__PURE__ */ Symbol.for("react.activity"), REACT_VIEW_TRANSITION_TYPE = /* @__PURE__ */ Symbol.for("react.view_transition"), MAYBE_ITERATOR_SYMBOL = Symbol.iterator, didWarnStateUpdateForUnmountedComponent = {}, ReactNoopUpdateQueue = {
          isMounted: function() {
            return false;
          },
          enqueueForceUpdate: function(publicInstance) {
            warnNoop(publicInstance, "forceUpdate");
          },
          enqueueReplaceState: function(publicInstance) {
            warnNoop(publicInstance, "replaceState");
          },
          enqueueSetState: function(publicInstance) {
            warnNoop(publicInstance, "setState");
          }
        }, assign = Object.assign, emptyObject = {};
        Object.freeze(emptyObject);
        Component.prototype.isReactComponent = {};
        Component.prototype.setState = function(partialState, callback) {
          if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState)
            throw Error(
              "takes an object of state variables to update or a function which returns an object of state variables."
            );
          this.updater.enqueueSetState(this, partialState, callback, "setState");
        };
        Component.prototype.forceUpdate = function(callback) {
          this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
        };
        var deprecatedAPIs = {
          isMounted: [
            "isMounted",
            "Instead, make sure to clean up subscriptions and pending requests in componentWillUnmount to prevent memory leaks."
          ],
          replaceState: [
            "replaceState",
            "Refactor your code to use setState instead (see https://github.com/facebook/react/issues/3236)."
          ]
        };
        for (fnName in deprecatedAPIs)
          deprecatedAPIs.hasOwnProperty(fnName) && defineDeprecationWarning(fnName, deprecatedAPIs[fnName]);
        ComponentDummy.prototype = Component.prototype;
        deprecatedAPIs = PureComponent.prototype = new ComponentDummy();
        deprecatedAPIs.constructor = PureComponent;
        assign(deprecatedAPIs, Component.prototype);
        deprecatedAPIs.isPureReactComponent = true;
        var isArrayImpl = Array.isArray, REACT_CLIENT_REFERENCE = /* @__PURE__ */ Symbol.for("react.client.reference"), ReactSharedInternals = {
          H: null,
          A: null,
          T: null,
          S: null,
          actQueue: null,
          asyncTransitions: 0,
          isBatchingLegacy: false,
          didScheduleLegacyUpdate: false,
          didUsePromise: false,
          thrownErrors: [],
          getCurrentStack: null,
          recentlyCreatedOwnerStacks: 0
        }, hasOwnProperty = Object.prototype.hasOwnProperty, createTask = console.createTask ? console.createTask : function() {
          return null;
        };
        deprecatedAPIs = {
          react_stack_bottom_frame: function(callStackForError) {
            return callStackForError();
          }
        };
        var specialPropKeyWarningShown, didWarnAboutOldJSXRuntime;
        var didWarnAboutElementRef = {};
        var unknownOwnerDebugStack = deprecatedAPIs.react_stack_bottom_frame.bind(
          deprecatedAPIs,
          UnknownOwner
        )();
        var unknownOwnerDebugTask = createTask(getTaskName(UnknownOwner));
        var didWarnAboutMaps = false, userProvidedKeyEscapeRegex = /\/+/g, reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
          if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
            var event = new window.ErrorEvent("error", {
              bubbles: true,
              cancelable: true,
              message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
              error
            });
            if (!window.dispatchEvent(event)) return;
          } else if ("object" === typeof process && "function" === typeof process.emit) {
            process.emit("uncaughtException", error);
            return;
          }
          console.error(error);
        }, didWarnAboutMessageChannel = false, enqueueTaskImpl = null, actScopeDepth = 0, didWarnNoAwaitAct = false, isFlushing = false, queueSeveralMicrotasks = "function" === typeof queueMicrotask ? function(callback) {
          queueMicrotask(function() {
            return queueMicrotask(callback);
          });
        } : enqueueTask;
        deprecatedAPIs = Object.freeze({
          __proto__: null,
          c: function(size) {
            return resolveDispatcher().useMemoCache(size);
          }
        });
        var fnName = {
          map: mapChildren,
          forEach: function(children, forEachFunc, forEachContext) {
            mapChildren(
              children,
              function() {
                forEachFunc.apply(this, arguments);
              },
              forEachContext
            );
          },
          count: function(children) {
            var n = 0;
            mapChildren(children, function() {
              n++;
            });
            return n;
          },
          toArray: function(children) {
            return mapChildren(children, function(child) {
              return child;
            }) || [];
          },
          only: function(children) {
            if (!isValidElement(children))
              throw Error(
                "React.Children.only expected to receive a single React element child."
              );
            return children;
          }
        };
        exports.Activity = REACT_ACTIVITY_TYPE;
        exports.Children = fnName;
        exports.Component = Component;
        exports.Fragment = REACT_FRAGMENT_TYPE;
        exports.Profiler = REACT_PROFILER_TYPE;
        exports.PureComponent = PureComponent;
        exports.StrictMode = REACT_STRICT_MODE_TYPE;
        exports.Suspense = REACT_SUSPENSE_TYPE;
        exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
        exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
        exports.__COMPILER_RUNTIME = deprecatedAPIs;
        exports.act = function(callback) {
          var prevActQueue = ReactSharedInternals.actQueue, prevActScopeDepth = actScopeDepth;
          actScopeDepth++;
          var queue = ReactSharedInternals.actQueue = null !== prevActQueue ? prevActQueue : [], didAwaitActCall = false;
          try {
            var result = callback();
          } catch (error) {
            ReactSharedInternals.thrownErrors.push(error);
          }
          if (0 < ReactSharedInternals.thrownErrors.length)
            throw popActScope(prevActQueue, prevActScopeDepth), callback = aggregateErrors(ReactSharedInternals.thrownErrors), ReactSharedInternals.thrownErrors.length = 0, callback;
          if (null !== result && "object" === typeof result && "function" === typeof result.then) {
            var thenable = result;
            queueSeveralMicrotasks(function() {
              didAwaitActCall || didWarnNoAwaitAct || (didWarnNoAwaitAct = true, console.error(
                "You called act(async () => ...) without await. This could lead to unexpected testing behaviour, interleaving multiple act calls and mixing their scopes. You should - await act(async () => ...);"
              ));
            });
            return {
              then: function(resolve, reject) {
                didAwaitActCall = true;
                thenable.then(
                  function(returnValue) {
                    popActScope(prevActQueue, prevActScopeDepth);
                    if (0 === prevActScopeDepth) {
                      try {
                        flushActQueue(queue), enqueueTask(function() {
                          return recursivelyFlushAsyncActWork(
                            returnValue,
                            resolve,
                            reject
                          );
                        });
                      } catch (error$0) {
                        ReactSharedInternals.thrownErrors.push(error$0);
                      }
                      if (0 < ReactSharedInternals.thrownErrors.length) {
                        var _thrownError = aggregateErrors(
                          ReactSharedInternals.thrownErrors
                        );
                        ReactSharedInternals.thrownErrors.length = 0;
                        reject(_thrownError);
                      }
                    } else resolve(returnValue);
                  },
                  function(error) {
                    popActScope(prevActQueue, prevActScopeDepth);
                    0 < ReactSharedInternals.thrownErrors.length ? (error = aggregateErrors(
                      ReactSharedInternals.thrownErrors
                    ), ReactSharedInternals.thrownErrors.length = 0, reject(error)) : reject(error);
                  }
                );
              }
            };
          }
          var returnValue$jscomp$0 = result;
          popActScope(prevActQueue, prevActScopeDepth);
          0 === prevActScopeDepth && (flushActQueue(queue), 0 !== queue.length && queueSeveralMicrotasks(function() {
            didAwaitActCall || didWarnNoAwaitAct || (didWarnNoAwaitAct = true, console.error(
              "A component suspended inside an `act` scope, but the `act` call was not awaited. When testing React components that depend on asynchronous data, you must await the result:\n\nawait act(() => ...)"
            ));
          }), ReactSharedInternals.actQueue = null);
          if (0 < ReactSharedInternals.thrownErrors.length)
            throw callback = aggregateErrors(ReactSharedInternals.thrownErrors), ReactSharedInternals.thrownErrors.length = 0, callback;
          return {
            then: function(resolve, reject) {
              didAwaitActCall = true;
              0 === prevActScopeDepth ? (ReactSharedInternals.actQueue = queue, enqueueTask(function() {
                return recursivelyFlushAsyncActWork(
                  returnValue$jscomp$0,
                  resolve,
                  reject
                );
              })) : resolve(returnValue$jscomp$0);
            }
          };
        };
        exports.addTransitionType = addTransitionType;
        exports.cache = function(fn) {
          return function() {
            return fn.apply(null, arguments);
          };
        };
        exports.cacheSignal = function() {
          return null;
        };
        exports.captureOwnerStack = function() {
          var getCurrentStack = ReactSharedInternals.getCurrentStack;
          return null === getCurrentStack ? null : getCurrentStack();
        };
        exports.cloneElement = function(element, config, children) {
          if (null === element || void 0 === element)
            throw Error(
              "The argument must be a React element, but you passed " + element + "."
            );
          var props = assign({}, element.props), key = element.key, owner = element._owner;
          if (null != config) {
            var JSCompiler_inline_result;
            a: {
              if (hasOwnProperty.call(config, "ref") && (JSCompiler_inline_result = Object.getOwnPropertyDescriptor(
                config,
                "ref"
              ).get) && JSCompiler_inline_result.isReactWarning) {
                JSCompiler_inline_result = false;
                break a;
              }
              JSCompiler_inline_result = void 0 !== config.ref;
            }
            JSCompiler_inline_result && (owner = getOwner());
            hasValidKey(config) && (checkKeyStringCoercion(config.key), key = "" + config.key);
            for (propName in config)
              !hasOwnProperty.call(config, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config.ref || (props[propName] = config[propName]);
          }
          var propName = arguments.length - 2;
          if (1 === propName) props.children = children;
          else if (1 < propName) {
            JSCompiler_inline_result = Array(propName);
            for (var i = 0; i < propName; i++)
              JSCompiler_inline_result[i] = arguments[i + 2];
            props.children = JSCompiler_inline_result;
          }
          props = ReactElement(
            element.type,
            key,
            props,
            owner,
            element._debugStack,
            element._debugTask
          );
          for (key = 2; key < arguments.length; key++)
            validateChildKeys(arguments[key]);
          return props;
        };
        exports.createContext = function(defaultValue) {
          defaultValue = {
            $$typeof: REACT_CONTEXT_TYPE,
            _currentValue: defaultValue,
            _currentValue2: defaultValue,
            _threadCount: 0,
            Provider: null,
            Consumer: null
          };
          defaultValue.Provider = defaultValue;
          defaultValue.Consumer = {
            $$typeof: REACT_CONSUMER_TYPE,
            _context: defaultValue
          };
          defaultValue._currentRenderer = null;
          defaultValue._currentRenderer2 = null;
          return defaultValue;
        };
        exports.createElement = function(type, config, children) {
          for (var i = 2; i < arguments.length; i++)
            validateChildKeys(arguments[i]);
          var propName;
          i = {};
          var key = null;
          if (null != config)
            for (propName in didWarnAboutOldJSXRuntime || !("__self" in config) || "key" in config || (didWarnAboutOldJSXRuntime = true, console.warn(
              "Your app (or one of its dependencies) is using an outdated JSX transform. Update to the modern JSX transform for faster performance: https://react.dev/link/new-jsx-transform"
            )), hasValidKey(config) && (checkKeyStringCoercion(config.key), key = "" + config.key), config)
              hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (i[propName] = config[propName]);
          var childrenLength = arguments.length - 2;
          if (1 === childrenLength) i.children = children;
          else if (1 < childrenLength) {
            for (var childArray = Array(childrenLength), _i = 0; _i < childrenLength; _i++)
              childArray[_i] = arguments[_i + 2];
            Object.freeze && Object.freeze(childArray);
            i.children = childArray;
          }
          if (type && type.defaultProps)
            for (propName in childrenLength = type.defaultProps, childrenLength)
              void 0 === i[propName] && (i[propName] = childrenLength[propName]);
          key && defineKeyPropWarningGetter(
            i,
            "function" === typeof type ? type.displayName || type.name || "Unknown" : type
          );
          (propName = 1e4 > ReactSharedInternals.recentlyCreatedOwnerStacks++) ? (childArray = Error.stackTraceLimit, Error.stackTraceLimit = 10, childrenLength = Error("react-stack-top-frame"), Error.stackTraceLimit = childArray) : childrenLength = unknownOwnerDebugStack;
          return ReactElement(
            type,
            key,
            i,
            getOwner(),
            childrenLength,
            propName ? createTask(getTaskName(type)) : unknownOwnerDebugTask
          );
        };
        exports.createRef = function() {
          var refObject = { current: null };
          Object.seal(refObject);
          return refObject;
        };
        exports.forwardRef = function(render) {
          null != render && render.$$typeof === REACT_MEMO_TYPE ? console.error(
            "forwardRef requires a render function but received a `memo` component. Instead of forwardRef(memo(...)), use memo(forwardRef(...))."
          ) : "function" !== typeof render ? console.error(
            "forwardRef requires a render function but was given %s.",
            null === render ? "null" : typeof render
          ) : 0 !== render.length && 2 !== render.length && console.error(
            "forwardRef render functions accept exactly two parameters: props and ref. %s",
            1 === render.length ? "Did you forget to use the ref parameter?" : "Any additional parameter will be undefined."
          );
          null != render && null != render.defaultProps && console.error(
            "forwardRef render functions do not support defaultProps. Did you accidentally pass a React component?"
          );
          var elementType = { $$typeof: REACT_FORWARD_REF_TYPE, render }, ownName;
          Object.defineProperty(elementType, "displayName", {
            enumerable: false,
            configurable: true,
            get: function() {
              return ownName;
            },
            set: function(name) {
              ownName = name;
              render.name || render.displayName || (Object.defineProperty(render, "name", { value: name }), render.displayName = name);
            }
          });
          return elementType;
        };
        exports.isValidElement = isValidElement;
        exports.lazy = function(ctor) {
          ctor = { _status: -1, _result: ctor };
          var lazyType = {
            $$typeof: REACT_LAZY_TYPE,
            _payload: ctor,
            _init: lazyInitializer
          }, ioInfo = {
            name: "lazy",
            start: -1,
            end: -1,
            value: null,
            owner: null,
            debugStack: Error("react-stack-top-frame"),
            debugTask: console.createTask ? console.createTask("lazy()") : null
          };
          ctor._ioInfo = ioInfo;
          lazyType._debugInfo = [{ awaited: ioInfo }];
          return lazyType;
        };
        exports.memo = function(type, compare) {
          null == type && console.error(
            "memo: The first argument must be a component. Instead received: %s",
            null === type ? "null" : typeof type
          );
          compare = {
            $$typeof: REACT_MEMO_TYPE,
            type,
            compare: void 0 === compare ? null : compare
          };
          var ownName;
          Object.defineProperty(compare, "displayName", {
            enumerable: false,
            configurable: true,
            get: function() {
              return ownName;
            },
            set: function(name) {
              ownName = name;
              type.name || type.displayName || (Object.defineProperty(type, "name", { value: name }), type.displayName = name);
            }
          });
          return compare;
        };
        exports.startTransition = startTransition;
        exports.unstable_useCacheRefresh = function() {
          return resolveDispatcher().useCacheRefresh();
        };
        exports.use = function(usable) {
          return resolveDispatcher().use(usable);
        };
        exports.useActionState = function(action, initialState, permalink) {
          return resolveDispatcher().useActionState(
            action,
            initialState,
            permalink
          );
        };
        exports.useCallback = function(callback, deps) {
          return resolveDispatcher().useCallback(callback, deps);
        };
        exports.useContext = function(Context) {
          var dispatcher = resolveDispatcher();
          Context.$$typeof === REACT_CONSUMER_TYPE && console.error(
            "Calling useContext(Context.Consumer) is not supported and will cause bugs. Did you mean to call useContext(Context) instead?"
          );
          return dispatcher.useContext(Context);
        };
        exports.useDebugValue = function(value, formatterFn) {
          return resolveDispatcher().useDebugValue(value, formatterFn);
        };
        exports.useDeferredValue = function(value, initialValue) {
          return resolveDispatcher().useDeferredValue(value, initialValue);
        };
        exports.useEffect = function(create, deps) {
          null == create && console.warn(
            "React Hook useEffect requires an effect callback. Did you forget to pass a callback to the hook?"
          );
          return resolveDispatcher().useEffect(create, deps);
        };
        exports.useEffectEvent = function(callback) {
          return resolveDispatcher().useEffectEvent(callback);
        };
        exports.useId = function() {
          return resolveDispatcher().useId();
        };
        exports.useImperativeHandle = function(ref, create, deps) {
          return resolveDispatcher().useImperativeHandle(ref, create, deps);
        };
        exports.useInsertionEffect = function(create, deps) {
          null == create && console.warn(
            "React Hook useInsertionEffect requires an effect callback. Did you forget to pass a callback to the hook?"
          );
          return resolveDispatcher().useInsertionEffect(create, deps);
        };
        exports.useLayoutEffect = function(create, deps) {
          null == create && console.warn(
            "React Hook useLayoutEffect requires an effect callback. Did you forget to pass a callback to the hook?"
          );
          return resolveDispatcher().useLayoutEffect(create, deps);
        };
        exports.useMemo = function(create, deps) {
          return resolveDispatcher().useMemo(create, deps);
        };
        exports.useOptimistic = function(passthrough, reducer) {
          return resolveDispatcher().useOptimistic(passthrough, reducer);
        };
        exports.useReducer = function(reducer, initialArg, init) {
          return resolveDispatcher().useReducer(reducer, initialArg, init);
        };
        exports.useRef = function(initialValue) {
          return resolveDispatcher().useRef(initialValue);
        };
        exports.useState = function(initialState) {
          return resolveDispatcher().useState(initialState);
        };
        exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
          return resolveDispatcher().useSyncExternalStore(
            subscribe,
            getSnapshot,
            getServerSnapshot
          );
        };
        exports.useTransition = function() {
          return resolveDispatcher().useTransition();
        };
        exports.version = "19.3.1";
        "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(Error());
      })();
    }
  });

  // node_modules/.pnpm/react@19.3.1/node_modules/react/index.js
  var require_react = __commonJS({
    "node_modules/.pnpm/react@19.3.1/node_modules/react/index.js"(exports, module) {
      "use strict";
      if (false) {
        module.exports = null;
      } else {
        module.exports = require_react_development();
      }
    }
  });

  // node_modules/.pnpm/react@19.3.1/node_modules/react/cjs/react-jsx-runtime.development.js
  var require_react_jsx_runtime_development = __commonJS({
    "node_modules/.pnpm/react@19.3.1/node_modules/react/cjs/react-jsx-runtime.development.js"(exports) {
      "use strict";
      (function() {
        function getComponentNameFromType(type) {
          if (null == type) return null;
          if ("function" === typeof type)
            return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
          if ("string" === typeof type) return type;
          switch (type) {
            case REACT_FRAGMENT_TYPE:
              return "Fragment";
            case REACT_PROFILER_TYPE:
              return "Profiler";
            case REACT_STRICT_MODE_TYPE:
              return "StrictMode";
            case REACT_SUSPENSE_TYPE:
              return "Suspense";
            case REACT_SUSPENSE_LIST_TYPE:
              return "SuspenseList";
            case REACT_ACTIVITY_TYPE:
              return "Activity";
            case REACT_VIEW_TRANSITION_TYPE:
              return "ViewTransition";
          }
          if ("object" === typeof type)
            switch ("number" === typeof type.tag && console.error(
              "Received an unexpected object in getComponentNameFromType(). This is likely a bug in React. Please file an issue."
            ), type.$$typeof) {
              case REACT_PORTAL_TYPE:
                return "Portal";
              case REACT_CONTEXT_TYPE:
                return type.displayName || "Context";
              case REACT_CONSUMER_TYPE:
                return (type._context.displayName || "Context") + ".Consumer";
              case REACT_FORWARD_REF_TYPE:
                var innerType = type.render;
                type = type.displayName;
                type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
                return type;
              case REACT_MEMO_TYPE:
                return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
              case REACT_LAZY_TYPE:
                innerType = type._payload;
                type = type._init;
                try {
                  return getComponentNameFromType(type(innerType));
                } catch (x) {
                }
            }
          return null;
        }
        function testStringCoercion(value) {
          return "" + value;
        }
        function checkKeyStringCoercion(value) {
          try {
            testStringCoercion(value);
            var JSCompiler_inline_result = false;
          } catch (e) {
            JSCompiler_inline_result = true;
          }
          if (JSCompiler_inline_result) {
            JSCompiler_inline_result = console;
            var JSCompiler_temp_const = JSCompiler_inline_result.error;
            var JSCompiler_inline_result$jscomp$0 = "function" === typeof Symbol && Symbol.toStringTag && value[Symbol.toStringTag] || value.constructor.name || "Object";
            JSCompiler_temp_const.call(
              JSCompiler_inline_result,
              "The provided key is an unsupported type %s. This value must be coerced to a string before using it here.",
              JSCompiler_inline_result$jscomp$0
            );
            return testStringCoercion(value);
          }
        }
        function getTaskName(type) {
          if (type === REACT_FRAGMENT_TYPE) return "<>";
          if ("object" === typeof type && null !== type && type.$$typeof === REACT_LAZY_TYPE)
            return "<...>";
          try {
            var name = getComponentNameFromType(type);
            return name ? "<" + name + ">" : "<...>";
          } catch (x) {
            return "<...>";
          }
        }
        function getOwner() {
          var dispatcher = ReactSharedInternals.A;
          return null === dispatcher ? null : dispatcher.getOwner();
        }
        function UnknownOwner() {
          return Error("react-stack-top-frame");
        }
        function hasValidKey(config) {
          if (hasOwnProperty.call(config, "key")) {
            var getter = Object.getOwnPropertyDescriptor(config, "key").get;
            if (getter && getter.isReactWarning) return false;
          }
          return void 0 !== config.key;
        }
        function defineKeyPropWarningGetter(props, displayName) {
          function warnAboutAccessingKey() {
            specialPropKeyWarningShown || (specialPropKeyWarningShown = true, console.error(
              "%s: `key` is not a prop. Trying to access it will result in `undefined` being returned. If you need to access the same value within the child component, you should pass it as a different prop. (https://react.dev/link/special-props)",
              displayName
            ));
          }
          warnAboutAccessingKey.isReactWarning = true;
          Object.defineProperty(props, "key", {
            get: warnAboutAccessingKey,
            configurable: true
          });
        }
        function elementRefGetterWithDeprecationWarning() {
          var componentName = getComponentNameFromType(this.type);
          didWarnAboutElementRef[componentName] || (didWarnAboutElementRef[componentName] = true, console.error(
            "Accessing element.ref was removed in React 19. ref is now a regular prop. It will be removed from the JSX Element type in a future release."
          ));
          componentName = this.props.ref;
          return void 0 !== componentName ? componentName : null;
        }
        function ReactElement(type, key, props, owner, debugStack, debugTask) {
          var refProp = props.ref;
          type = {
            $$typeof: REACT_ELEMENT_TYPE,
            type,
            key,
            props,
            _owner: owner
          };
          null !== (void 0 !== refProp ? refProp : null) ? Object.defineProperty(type, "ref", {
            enumerable: false,
            get: elementRefGetterWithDeprecationWarning
          }) : Object.defineProperty(type, "ref", { enumerable: false, value: null });
          type._store = {};
          Object.defineProperty(type._store, "validated", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: 0
          });
          Object.defineProperty(type, "_debugInfo", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: null
          });
          Object.defineProperty(type, "_debugStack", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: debugStack
          });
          Object.defineProperty(type, "_debugTask", {
            configurable: false,
            enumerable: false,
            writable: true,
            value: debugTask
          });
          Object.freeze && (Object.freeze(type.props), Object.freeze(type));
          return type;
        }
        function jsxDEVImpl(type, config, maybeKey, isStaticChildren, debugStack, debugTask) {
          var children = config.children;
          if (void 0 !== children)
            if (isStaticChildren)
              if (isArrayImpl(children)) {
                for (isStaticChildren = 0; isStaticChildren < children.length; isStaticChildren++)
                  validateChildKeys(children[isStaticChildren]);
                Object.freeze && Object.freeze(children);
              } else
                console.error(
                  "React.jsx: Static children should always be an array. You are likely explicitly calling React.jsxs or React.jsxDEV. Use the Babel transform instead."
                );
            else validateChildKeys(children);
          if (hasOwnProperty.call(config, "key")) {
            children = getComponentNameFromType(type);
            var keys = Object.keys(config).filter(function(k) {
              return "key" !== k;
            });
            isStaticChildren = 0 < keys.length ? "{key: someKey, " + keys.join(": ..., ") + ": ...}" : "{key: someKey}";
            didWarnAboutKeySpread[children + isStaticChildren] || (keys = 0 < keys.length ? "{" + keys.join(": ..., ") + ": ...}" : "{}", console.error(
              'A props object containing a "key" prop is being spread into JSX:\n  let props = %s;\n  <%s {...props} />\nReact keys must be passed directly to JSX without using spread:\n  let props = %s;\n  <%s key={someKey} {...props} />',
              isStaticChildren,
              children,
              keys,
              children
            ), didWarnAboutKeySpread[children + isStaticChildren] = true);
          }
          children = null;
          void 0 !== maybeKey && (checkKeyStringCoercion(maybeKey), children = "" + maybeKey);
          hasValidKey(config) && (checkKeyStringCoercion(config.key), children = "" + config.key);
          if ("key" in config) {
            maybeKey = {};
            for (var propName in config)
              "key" !== propName && (maybeKey[propName] = config[propName]);
          } else maybeKey = config;
          children && defineKeyPropWarningGetter(
            maybeKey,
            "function" === typeof type ? type.displayName || type.name || "Unknown" : type
          );
          return ReactElement(
            type,
            children,
            maybeKey,
            getOwner(),
            debugStack,
            debugTask
          );
        }
        function validateChildKeys(node) {
          isValidElement(node) ? node._store && (node._store.validated = 1) : "object" === typeof node && null !== node && node.$$typeof === REACT_LAZY_TYPE && ("fulfilled" === node._payload.status ? isValidElement(node._payload.value) && node._payload.value._store && (node._payload.value._store.validated = 1) : node._store && (node._store.validated = 1));
        }
        function isValidElement(object) {
          return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
        }
        var React = require_react(), REACT_ELEMENT_TYPE = /* @__PURE__ */ Symbol.for("react.transitional.element"), REACT_PORTAL_TYPE = /* @__PURE__ */ Symbol.for("react.portal"), REACT_FRAGMENT_TYPE = /* @__PURE__ */ Symbol.for("react.fragment"), REACT_STRICT_MODE_TYPE = /* @__PURE__ */ Symbol.for("react.strict_mode"), REACT_PROFILER_TYPE = /* @__PURE__ */ Symbol.for("react.profiler"), REACT_CONSUMER_TYPE = /* @__PURE__ */ Symbol.for("react.consumer"), REACT_CONTEXT_TYPE = /* @__PURE__ */ Symbol.for("react.context"), REACT_FORWARD_REF_TYPE = /* @__PURE__ */ Symbol.for("react.forward_ref"), REACT_SUSPENSE_TYPE = /* @__PURE__ */ Symbol.for("react.suspense"), REACT_SUSPENSE_LIST_TYPE = /* @__PURE__ */ Symbol.for("react.suspense_list"), REACT_MEMO_TYPE = /* @__PURE__ */ Symbol.for("react.memo"), REACT_LAZY_TYPE = /* @__PURE__ */ Symbol.for("react.lazy"), REACT_ACTIVITY_TYPE = /* @__PURE__ */ Symbol.for("react.activity"), REACT_VIEW_TRANSITION_TYPE = /* @__PURE__ */ Symbol.for("react.view_transition"), REACT_CLIENT_REFERENCE = /* @__PURE__ */ Symbol.for("react.client.reference"), ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, hasOwnProperty = Object.prototype.hasOwnProperty, isArrayImpl = Array.isArray, createTask = console.createTask ? console.createTask : function() {
          return null;
        };
        React = {
          react_stack_bottom_frame: function(callStackForError) {
            return callStackForError();
          }
        };
        var specialPropKeyWarningShown;
        var didWarnAboutElementRef = {};
        var unknownOwnerDebugStack = React.react_stack_bottom_frame.bind(
          React,
          UnknownOwner
        )();
        var unknownOwnerDebugTask = createTask(getTaskName(UnknownOwner));
        var didWarnAboutKeySpread = {};
        exports.Fragment = REACT_FRAGMENT_TYPE;
        exports.jsx = function(type, config, maybeKey) {
          var trackActualOwner = 1e4 > ReactSharedInternals.recentlyCreatedOwnerStacks++;
          if (trackActualOwner) {
            var previousStackTraceLimit = Error.stackTraceLimit;
            Error.stackTraceLimit = 10;
            var debugStackDEV = Error("react-stack-top-frame");
            Error.stackTraceLimit = previousStackTraceLimit;
          } else debugStackDEV = unknownOwnerDebugStack;
          return jsxDEVImpl(
            type,
            config,
            maybeKey,
            false,
            debugStackDEV,
            trackActualOwner ? createTask(getTaskName(type)) : unknownOwnerDebugTask
          );
        };
        exports.jsxs = function(type, config, maybeKey) {
          var trackActualOwner = 1e4 > ReactSharedInternals.recentlyCreatedOwnerStacks++;
          if (trackActualOwner) {
            var previousStackTraceLimit = Error.stackTraceLimit;
            Error.stackTraceLimit = 10;
            var debugStackDEV = Error("react-stack-top-frame");
            Error.stackTraceLimit = previousStackTraceLimit;
          } else debugStackDEV = unknownOwnerDebugStack;
          return jsxDEVImpl(
            type,
            config,
            maybeKey,
            true,
            debugStackDEV,
            trackActualOwner ? createTask(getTaskName(type)) : unknownOwnerDebugTask
          );
        };
      })();
    }
  });

  // node_modules/.pnpm/react@19.3.1/node_modules/react/jsx-runtime.js
  var require_jsx_runtime = __commonJS({
    "node_modules/.pnpm/react@19.3.1/node_modules/react/jsx-runtime.js"(exports, module) {
      "use strict";
      if (false) {
        module.exports = null;
      } else {
        module.exports = require_react_jsx_runtime_development();
      }
    }
  });

  // src/shared/constants.ts
  var PLUGIN_ID = "@wujiaming88/dsh-creator-studio";
  var STUDIO_API_PREFIX = "/creator-studio/api";
  var PRODUCT_NAME = "\u96D5\u9F99\u9601";
  var PRODUCT_NAME_EN = "Creator Studio";
  var DSH_ENVIRONMENT_ID = "dsh";

  // src/client/api.ts
  var StudioApiError = class extends Error {
    code;
    status;
    constructor(message, code = "API_ERROR", status = 0) {
      super(message);
      this.name = "StudioApiError";
      this.code = code;
      this.status = status;
    }
  };
  async function parseJson(response) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }
  function createApi(fetcher = (input, init) => fetch(input, init), base = STUDIO_API_PREFIX) {
    async function request(path, init) {
      let response;
      try {
        response = await fetcher(`${base}${path}`, init);
      } catch {
        throw new StudioApiError("\u65E0\u6CD5\u8FDE\u63A5\u672C\u5730\u5DE5\u4F5C\u53F0\uFF0C\u8BF7\u786E\u8BA4\u63D2\u4EF6\u5DF2\u542F\u7528\u540E\u91CD\u8BD5\u3002", "NETWORK_ERROR");
      }
      const data = await parseJson(response);
      if (!response.ok) {
        const error = (data && typeof data === "object" ? data.error : void 0) ?? {};
        const message = typeof error.message === "string" ? error.message : "\u5DE5\u4F5C\u53F0\u8BF7\u6C42\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002";
        const code = typeof error.code === "string" ? error.code : "API_ERROR";
        throw new StudioApiError(message, code, response.status);
      }
      return data;
    }
    return {
      async snapshot() {
        return await request("/snapshot");
      },
      async action(type, payload = {}) {
        return await request("/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, payload })
        });
      },
      exportUrl(exportId, fileKey) {
        const basePath = `${base}/export/${encodeURIComponent(exportId)}`;
        return fileKey ? `${basePath}/files/${encodeURIComponent(fileKey)}` : basePath;
      },
      exportMediaUrl(exportId, mediaKey) {
        return `${base}/export/${encodeURIComponent(exportId)}/media/${encodeURIComponent(mediaKey)}`;
      },
      exportPackageUrl(exportId) {
        return `${base}/export/${encodeURIComponent(exportId)}/package.zip`;
      },
      mediaUrl(mediaId) {
        return `${base}/media/${encodeURIComponent(mediaId)}`;
      }
    };
  }
  var defaultApi = createApi();

  // src/client/icons.ts
  var ICON_PATHS = {
    home: ["M3 11.5 12 4l9 7.5V21H3z", "M9 21v-6h6v6"],
    file: ["M6 3h8l4 4v14H6z", "M14 3v4h4", "M9 12h6", "M9 16h6"],
    flow: ["M4 5h6v5H4z", "M14 14h6v5h-6z", "M10 7.5h1a3 3 0 0 1 3 3V14", "M7 10v4"],
    role: ["M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M3 20a6 6 0 0 1 12 0", "M16 8a3 3 0 0 1 0 6", "M17.5 20a5 5 0 0 0-3.4-4.7"],
    skill: ["M12 3l2.4 6.2L21 12l-6.6 2.8L12 21l-2.4-6.2L3 12l6.6-2.8L12 3z", "M19 3v4", "M17 5h4"],
    capability: ["M7 7h10v10H7z", "M10 3v4", "M14 3v4", "M10 17v4", "M14 17v4", "M3 10h4", "M3 14h4", "M17 10h4", "M17 14h4"],
    plus: ["M12 5v14", "M5 12h14"],
    search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M16.2 16.2 21 21"],
    arrowLeft: ["M19 12H5", "M11 6l-6 6 6 6"],
    arrowRight: ["M5 12h14", "M13 6l6 6-6 6"],
    check: ["M5 12.5l4.5 4.5L19 7.5"],
    alert: ["M12 3 2.5 20h19L12 3z", "M12 9v5", "M12 17.2v.2"],
    clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7v5l3.2 2"],
    refresh: ["M20 12a8 8 0 1 1-2.3-5.6", "M20 4v5h-5"],
    edit: ["M4 20h4L19 9l-4-4L4 16v4z", "M13.5 6.5l4 4"],
    pen: ["M4 20h4L19 9l-4-4L4 16v4z", "M13.5 6.5l4 4"],
    download: ["M12 3v12", "M7 10l5 5 5-5", "M4 20h16"],
    close: ["M6 6l12 12", "M18 6 6 18"],
    play: ["M8 5l11 7-11 7z"],
    shield: ["M12 3l8 3v6c0 4.5-3.5 7.5-8 9-4.5-1.5-8-4.5-8-9V6l8-3z", "M8.5 12l2.3 2.3 4.7-4.7"],
    image: ["M4 5h16v14H4z", "M4 16l5-5 4 4 3-3 4 4", "M8.2 9.2h.1"],
    video: ["M4 6h12v12H4z", "M16 10l4-2v8l-4-2"],
    audio: ["M4 10v4", "M8 7v10", "M12 4v16", "M16 8v8", "M20 11v2"],
    cube: ["M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z", "M4 7.5l8 4.5 8-4.5", "M12 12v9"],
    book: ["M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2V5z", "M6 19h12"],
    info: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 11v6", "M12 7.5v.2"],
    sparkle: ["M12 2.5l2.5 6.5 6.5 2.6-6.5 2.8L12 21l-2.5-6.6L3 11.6 9.5 9 12 2.5z"],
    chevronRight: ["M9 5l7 7-7 7"],
    lock: ["M7 11V8a5 5 0 0 1 10 0v3", "M5 11h14v9H5z"],
    trash: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13", "M10 11v6", "M14 11v6"],
    copy: ["M8 8h11v12H8z", "M5 16H4V4h11v1"]
  };

  // src/client/format.ts
  var PROJECT_STATUS = {
    idea: { label: "\u5F85\u751F\u6210", tone: "neutral", hint: "\u8FD8\u6CA1\u6709\u521D\u7A3F\uFF0C\u5148\u628A\u7B80\u62A5\u5199\u6E05\u695A\u3002" },
    in_review: { label: "\u5F85\u786E\u8BA4", tone: "warning", hint: "\u81EA\u52A8\u6821\u9A8C\u5DF2\u901A\u8FC7\uFF0C\u7B49\u4F60\u786E\u8BA4\u8FD9\u4E2A\u7248\u672C\u3002" },
    needs_changes: { label: "\u5F85\u4FEE\u6539", tone: "danger", hint: "\u6709\u786C\u95EE\u9898\u9700\u8981\u89E3\u51B3\uFF0C\u4FEE\u6539\u540E\u518D\u9001\u5BA1\u3002" },
    approved: { label: "\u5DF2\u786E\u8BA4", tone: "success", hint: "\u53EF\u4EE5\u5BFC\u51FA\u542B\u6E20\u9053\u7D20\u6750\u7684\u53D1\u5E03\u5305\u3002" },
    exported: { label: "\u5DF2\u5BFC\u51FA", tone: "info", hint: "\u53D1\u5E03\u5305\u5DF2\u751F\u6210\uFF0C\u53EF\u6574\u5305\u4E0B\u8F7D\u3002" }
  };
  var RUN_STATUS = {
    waiting_confirmation: { label: "\u7B49\u5F85\u786E\u8BA4", tone: "warning", hint: "\u5185\u5BB9\u5DF2\u7ECF\u51C6\u5907\u597D\uFF0C\u7B49\u5F85\u521B\u4F5C\u8005\u786E\u8BA4\u3002" },
    ready_to_export: { label: "\u53EF\u4EE5\u5BFC\u51FA", tone: "success", hint: "\u4EBA\u5DE5\u786E\u8BA4\u5DF2\u5B8C\u6210\uFF0C\u53EF\u4EE5\u5BFC\u51FA\u53D1\u5E03\u5305\u3002" },
    completed: { label: "\u5DF2\u5B8C\u6210", tone: "info", hint: "\u53D1\u5E03\u5305\u5DF2\u751F\u6210\u5E76\u7559\u6863\u3002" },
    needs_attention: { label: "\u9700\u8981\u5904\u7406", tone: "danger", hint: "\u6709\u786C\u95EE\u9898\u6216\u5185\u5BB9\u88AB\u9000\u56DE\u4FEE\u6539\u3002" }
  };
  var MODEL_CAPABILITY_LABEL = {
    text: "\u6587\u672C",
    image: "\u56FE\u7247",
    video: "\u89C6\u9891",
    audio: "\u8BED\u97F3",
    "3d": "3D"
  };
  function statusOf(status) {
    return PROJECT_STATUS[status] ?? { label: status, tone: "neutral", hint: "" };
  }
  function clipText(text, max) {
    const chars = Array.from(text);
    if (chars.length <= max) return text;
    return `${chars.slice(0, Math.max(0, max - 1)).join("")}\u2026`;
  }
  function previewText(text, max = 90) {
    return clipText(text.replace(/\s+/g, " ").trim(), max);
  }
  function errorCount(review) {
    return review?.issues.filter((issue) => issue.level === "error").length ?? 0;
  }
  function warningCount(review) {
    return review?.issues.filter((issue) => issue.level === "warning").length ?? 0;
  }
  function relativeTime(iso, nowMs = Date.now()) {
    const then = Date.parse(iso);
    if (Number.isNaN(then)) return iso;
    const seconds = Math.max(0, Math.floor((nowMs - then) / 1e3));
    if (seconds < 60) return "\u521A\u521A";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} \u5206\u949F\u524D`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} \u5C0F\u65F6\u524D`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} \u5929\u524D`;
    const date = new Date(then);
    return `${date.getMonth() + 1} \u6708 ${date.getDate()} \u65E5`;
  }
  function issueBadge(review) {
    if (!review) return "\u5C1A\u672A\u5BA1\u7A3F";
    const errors = errorCount(review);
    const warnings = warningCount(review);
    if (errors) return `${errors} \u4E2A\u786C\u95EE\u9898`;
    if (warnings) return `${warnings} \u4E2A\u63D0\u9192`;
    return "\u5168\u90E8\u901A\u8FC7";
  }
  function stageIndex(status) {
    if (status === "idea") return 1;
    if (status === "needs_changes") return 2;
    if (status === "in_review") return 3;
    if (status === "approved") return 4;
    return 5;
  }
  function diffSummary(before, after) {
    const a = before.split("\n");
    const b = after.split("\n");
    if (a.length * b.length > 2e5) {
      return { added: Math.max(0, b.length - a.length), removed: Math.max(0, a.length - b.length) };
    }
    const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = 1; i <= a.length; i += 1) {
      for (let j = 1; j <= b.length; j += 1) {
        dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    const lcs = dp[a.length][b.length];
    return { added: b.length - lcs, removed: a.length - lcs };
  }

  // src/client/core.tsx
  var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
  var FALLBACK_CHANNEL = {
    id: "unknown",
    name: "\u672A\u77E5\u6E20\u9053",
    platform: "",
    format: "",
    color: "#6b7280",
    context: "",
    revision: 0,
    updatedAt: ""
  };
  function channelFor(channels, id) {
    return channels.find((channel) => channel.id === id) ?? channels[0] ?? FALLBACK_CHANNEL;
  }
  function stableContentOf(skill) {
    return skill.versions.find((version) => version.version === skill.stableVersion)?.content ?? "";
  }
  function isSkillDraftChanged(skill) {
    return skill.draft.trim() !== stableContentOf(skill).trim();
  }
  var ROLE_TONES = ["#3B82F6", "#7C5CFF", "#F25F7A", "#D97706", "#0EA5A4", "#8B5CF6", "#EC4899"];
  function roleTone(role) {
    const name = role.name || "";
    let hash = 0;
    for (const char of name) hash = hash * 31 + char.codePointAt(0) >>> 0;
    return ROLE_TONES[hash % ROLE_TONES.length];
  }
  function roleInitial(role) {
    return Array.from(role.name.trim())[0] ?? "\u5C97";
  }
  function createCore(React) {
    const { useEffect, useId, useRef } = React;
    function Icon({ name, size = 18 }) {
      const paths = ICON_PATHS[name] ?? ICON_PATHS.info;
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.8",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": "true",
          focusable: "false",
          style: { display: "block", flexShrink: 0 },
          children: paths.map((d, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d }, index))
        }
      );
    }
    function Badge({ tone = "neutral", children }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `cs-badge cs-badge--${tone}`, children });
    }
    function StatusBadge({ status }) {
      const meta = statusOf(status);
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: meta.tone, children: meta.label });
    }
    function RoleAvatar({ role, size = "sm" }) {
      const modifier = size === "big" ? " cs-avatar--big" : size === "role" ? " cs-avatar--role" : "";
      const tone = roleTone(role);
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "span",
        {
          className: `cs-avatar${modifier}`,
          style: { "--cs-tone": tone },
          title: role.name,
          "aria-label": role.name,
          children: roleInitial(role)
        }
      );
    }
    function ChannelChip({ channel, small = false }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "span",
        {
          className: `cs-chip${small ? " cs-chip--sm" : ""}`,
          style: { "--cs-tone": channel.color },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-chipIcon" }),
            channel.name
          ]
        }
      );
    }
    function SegmentedControl({ label, value, options, onChange }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-segmented", role: "group", "aria-label": label, children: options.map((option) => {
        const active = option.value === value;
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: `cs-segment${active ? " cs-segment--active" : ""}`,
            "aria-pressed": active,
            onClick: () => onChange(option.value),
            children: [
              option.icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: option.icon, size: 14 }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: option.label }),
              option.count !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-segmentCount", children: option.count }) : null
            ]
          },
          option.value
        );
      }) });
    }
    function Switch({ checked, onChange, label, disabled = false }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          role: "switch",
          "aria-checked": checked,
          className: `cs-switch${checked ? " cs-switch--on" : ""}`,
          onClick: () => {
            if (!disabled) onChange(!checked);
          },
          disabled,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-switchTrack", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-switchThumb" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label })
          ]
        }
      );
    }
    function ScoreRing({ score }) {
      const safe = Math.max(0, Math.min(100, Number(score) || 0));
      const tone = safe >= 85 ? "var(--cs-success)" : safe >= 60 ? "var(--cs-warn)" : "var(--cs-error)";
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "div",
        {
          className: "cs-scoreRing",
          style: { "--cs-tone": tone, "--cs-score": `${safe}%` },
          role: "img",
          "aria-label": `\u5BA1\u7A3F\u8BC4\u5206 ${safe} \u5206`,
          children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "cs-scoreInner", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-scoreValue", children: safe }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-scoreLabel", children: "/100" })
          ] })
        }
      );
    }
    function ProjectMiniRow({ project, channels, onOpen }) {
      const channel = channelFor(channels, project.channelIds[0]);
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "cs-projRow",
          onClick: () => onOpen(project.id),
          "aria-label": `\u6253\u5F00\u300A${project.title}\u300B`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-cover", style: { "--cs-tone": channel.color }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-coverGlyph", children: Array.from(channel.name)[0] ?? "\u7A3F" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cs-projBody", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cs-projTop", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-projTitle", children: project.title }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, { status: project.status })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-projDesc", children: previewText(project.brief || project.master.thesis || "\u8FD8\u6CA1\u6709\u7B80\u62A5\u3002", 72) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cs-projMeta", children: [
                project.channelIds.slice(0, 2).map((id) => {
                  const item = channelFor(channels, id);
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelChip, { channel: item, small: true }, id);
                }),
                project.channelIds.length > 2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                  "+",
                  project.channelIds.length - 2
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: relativeTime(project.updatedAt) }),
                project.isSample ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u793A\u4F8B" }) : null
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-projArrow", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "chevronRight", size: 16 }) })
          ]
        }
      );
    }
    function ProjectRowBig({ project, channels, onOpen }) {
      const channel = channelFor(channels, project.channelIds[0]);
      const thesis = project.master.thesis || project.brief || "\u8FD9\u4E2A\u9009\u9898\u8FD8\u6CA1\u6709\u7B80\u62A5\u3002";
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "cs-projectRow",
          onClick: () => onOpen(project.id),
          "aria-label": `\u6253\u5F00\u300A${project.title}\u300B`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cs-cover cs-cover--big", style: { "--cs-tone": channel.color }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-coverGlyph", children: Array.from(channel.name)[0] ?? "\u7A3F" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-coverLabel", children: channel.platform || "\u9009\u9898" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cs-projectRowBody", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cs-chipRow", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, { status: project.status }),
                project.isSample ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-chip cs-chip--sm", children: "\u793A\u4F8B\u5185\u5BB9" }) : null,
                project.isSample ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-chip cs-chip--sm", children: "\u6211\u7684\u5185\u5BB9" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-projectRowTitle", children: project.title }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-projectRowDesc", children: previewText(thesis, 118) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cs-projectRowMeta", children: [
                project.channelIds.map((id) => {
                  const item = channelFor(channels, id);
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChannelChip, { channel: item, small: true }, id);
                }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: relativeTime(project.updatedAt) }),
                project.variants.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                  "\xB7 ",
                  project.variants.length,
                  " \u7BC7\u6E20\u9053\u7A3F"
                ] }) : null
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cs-projectRowSide", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-metaText", children: project.status === "idea" ? "\u53BB\u5F00\u59CB" : "\u7EE7\u7EED\u5904\u7406" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "chevronRight", size: 17 })
            ] })
          ]
        }
      );
    }
    function PageHeading({ eyebrow, title, subtitle, actions }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "cs-viewHead", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          eyebrow ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-eyebrow", children: eyebrow }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-viewTitleRow", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "cs-viewTitle", children: title }) }),
          subtitle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "cs-viewSub", children: subtitle }) : null
        ] }),
        actions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-headActions", children: actions }) : null
      ] });
    }
    function Field({ label, hint, children }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "cs-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-fieldLabel", children: label }),
        children,
        hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-fieldHint", children: hint }) : null
      ] });
    }
    function Modal({ title, subtitle, onClose, children, footer, onSubmit, wide = false }) {
      const titleId = useId();
      const dialogRef = useRef(null);
      const closeRef = useRef(onClose);
      closeRef.current = onClose;
      useEffect(() => {
        const previous = typeof document !== "undefined" ? document.activeElement : null;
        const dialog = dialogRef.current;
        if (dialog && typeof dialog.focus === "function") dialog.focus();
        function onKeyDown(event) {
          if (event.key === "Escape") {
            event.preventDefault();
            closeRef.current?.();
            return;
          }
          if (event.key !== "Tab" || !dialog) return;
          const focusable = Array.from(
            dialog.querySelectorAll(
              'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          );
          if (!focusable.length) {
            event.preventDefault();
            return;
          }
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
        document.addEventListener("keydown", onKeyDown, true);
        return () => {
          document.removeEventListener("keydown", onKeyDown, true);
          if (previous && typeof previous.focus === "function") previous.focus();
        };
      }, []);
      const body = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-modalBody", children }),
        footer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-modalFoot", children: footer }) : null
      ] });
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "div",
        {
          className: "cs-modalBackdrop",
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose();
          },
          children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "div",
            {
              ref: dialogRef,
              className: `cs-modal${wide ? " cs-modal--wide" : ""}`,
              role: "dialog",
              "aria-modal": "true",
              "aria-labelledby": titleId,
              tabIndex: -1,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "cs-modalHead", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-modalTitle", id: titleId, children: title }),
                    subtitle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-modalSubtitle", children: subtitle }) : null
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "cs-modalClose", "aria-label": "\u5173\u95ED", onClick: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "close", size: 17 }) })
                ] }),
                onSubmit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "form",
                  {
                    className: "cs-modalForm",
                    onSubmit: (event) => {
                      event.preventDefault();
                      onSubmit(event);
                    },
                    children: body
                  }
                ) : body
              ]
            }
          )
        }
      );
    }
    return {
      Icon,
      Badge,
      StatusBadge,
      RoleAvatar,
      ChannelChip,
      SegmentedControl,
      Switch,
      ScoreRing,
      ProjectMiniRow,
      ProjectRowBig,
      PageHeading,
      Field,
      Modal,
      channelFor,
      stableContentOf,
      isSkillDraftChanged,
      FALLBACK_CHANNEL
    };
  }

  // src/client/pages-content.tsx
  var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
  function createContentPages(React, core) {
    const { useState, useEffect } = React;
    const {
      Icon,
      StatusBadge,
      Badge,
      ChannelChip,
      SegmentedControl,
      ScoreRing,
      ProjectMiniRow,
      ProjectRowBig,
      PageHeading,
      Modal,
      channelFor: channelFor2
    } = core;
    const STATUS_FILTERS = [
      { value: "all", label: "\u5168\u90E8" },
      { value: "in_review", label: "\u5F85\u786E\u8BA4" },
      { value: "needs_changes", label: "\u5F85\u4FEE\u6539" },
      { value: "approved", label: "\u5DF2\u786E\u8BA4" },
      { value: "exported", label: "\u5DF2\u5BFC\u51FA" },
      { value: "idea", label: "\u5F85\u751F\u6210" }
    ];
    const MEDIA_WORD2 = { image: "\u56FE\u50CF", video: "\u89C6\u9891", audio: "\u97F3\u9891", "3d": "3D" };
    const BOARD_COLUMNS = [
      { status: "idea", label: "\u5F85\u751F\u6210" },
      { status: "needs_changes", label: "\u5F85\u4FEE\u6539" },
      { status: "in_review", label: "\u5F85\u786E\u8BA4" },
      { status: "approved", label: "\u5DF2\u786E\u8BA4" },
      { status: "exported", label: "\u5DF2\u5BFC\u51FA" }
    ];
    const ACTIVITY_ICONS = {
      project: "file",
      review: "shield",
      approval: "check",
      export: "download",
      skill: "skill",
      role: "role",
      workflow: "flow",
      model: "capability",
      media: "image"
    };
    function ProjectBoard({ projects, channels, onOpenProject }) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-board", "aria-label": "\u5185\u5BB9\u751F\u4EA7\u770B\u677F", children: BOARD_COLUMNS.map((column) => {
        const cards = projects.filter((project) => project.status === column.status).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
        return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: `cs-boardCol cs-boardCol--${column.status}`, "aria-label": column.label, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h3", { className: "cs-boardColHead", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-boardColLabel", children: column.label }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-boardColCount", children: cards.length })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-boardCards", children: [
            cards.map((project) => {
              const count = project.variants?.length ?? 0;
              const attached = project.attachments?.length ?? 0;
              return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "button",
                {
                  type: "button",
                  className: "cs-boardCard",
                  onClick: () => onOpenProject(project.id),
                  "aria-label": `\u6253\u5F00\u300A${project.title}\u300B`,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-boardCardChannels", children: project.channelIds.slice(0, 3).map((id) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ChannelChip, { channel: channelFor2(channels, id), small: true }, id)) }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-boardCardTitle", children: project.title }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-boardCardFoot", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-boardCardStat", children: count ? `\u6E20\u9053 ${count}` : "\u672A\u751F\u6210" }),
                      attached ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-boardCardStat", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "image", size: 11 }),
                        " ",
                        attached
                      ] }) : null,
                      project.review ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-boardScore", title: "\u89C4\u5219\u5BA1\u7A3F\u8BC4\u5206", children: project.review.score }) : null,
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-boardArrow", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "arrowRight", size: 13 }) })
                    ] })
                  ]
                },
                project.id
              );
            }),
            cards.length ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-boardEmpty", "aria-hidden": "true", children: "\u2014" })
          ] })
        ] }, column.status);
      }) });
    }
    function OverviewPage({ snapshot, onOpenProject, onNavigate, onNewProject, exportPackageUrl }) {
      const projects = snapshot.projects;
      const pending = projects.filter((project) => project.status === "in_review" || project.status === "needs_changes");
      const waiting = projects.filter((project) => project.status === "in_review");
      const needs = projects.filter((project) => project.status === "needs_changes");
      const approved = projects.filter((project) => project.status === "approved");
      const exported = projects.filter((project) => project.status === "exported");
      const assets = (snapshot.media ?? []).filter((item) => item.status === "succeeded" && item.fileName);
      const exports = [...snapshot.exports ?? []].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const activities = (snapshot.activities ?? []).slice(0, 4);
      const metrics = [
        {
          id: "pending",
          label: "\u5F85\u5904\u7406",
          value: pending.length,
          caption: `\u5F85\u786E\u8BA4 ${waiting.length} \xB7 \u5F85\u4FEE\u6539 ${needs.length}`,
          onClick: () => pending[0] ? onOpenProject(pending[0].id) : onNavigate("content")
        },
        {
          id: "approved",
          label: "\u5F85\u5BFC\u51FA",
          value: approved.length,
          caption: "\u5DF2\u786E\u8BA4",
          onClick: () => approved[0] ? onOpenProject(approved[0].id) : onNavigate("content")
        },
        {
          id: "exported",
          label: "\u5DF2\u5BFC\u51FA",
          value: exported.length,
          caption: "\u53D1\u5E03\u5305",
          onClick: () => exported[0] ? onOpenProject(exported[0].id) : onNavigate("content")
        },
        { id: "assets", label: "\u7D20\u6750", value: assets.length, caption: "\u53EF\u7528", onClick: () => onNavigate("assets") }
      ];
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-page cs-overviewPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          PageHeading,
          {
            title: "\u603B\u89C8",
            actions: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: onNewProject, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "plus", size: 15 }),
              " \u65B0\u5EFA\u9009\u9898"
            ] })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("section", { className: "cs-kpiRow", "aria-label": "\u751F\u4EA7\u6982\u89C8", children: metrics.map((metric) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-kpi", onClick: metric.onClick, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-kpiTop", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: metric.label }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "arrowRight", size: 13 })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { className: "cs-kpiValue", children: metric.value }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-kpiCaption", children: metric.caption })
        ] }, metric.id)) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "cs-boardSection", "aria-label": "\u751F\u4EA7\u770B\u677F", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-listHead", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u751F\u4EA7\u770B\u677F" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-linkBtn", onClick: () => onNavigate("content"), children: [
              "\u5185\u5BB9\u5E93 ",
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "arrowRight", size: 13 })
            ] })
          ] }),
          projects.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ProjectBoard, { projects, channels: snapshot.channels, onOpenProject }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-emptyTitle", children: "\u8FD8\u6CA1\u6709\u5185\u5BB9" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: onNewProject, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "plus", size: 15 }),
              " \u65B0\u5EFA\u9009\u9898"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-overviewFooter", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "cs-overviewBlock", "aria-label": "\u6700\u8FD1\u5BFC\u51FA", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-listHead", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u6700\u8FD1\u5BFC\u51FA" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-countMeta", children: [
                exports.length,
                " \u4E2A\u53D1\u5E03\u5305"
              ] })
            ] }),
            exports.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-recentExports", children: exports.slice(0, 3).map((record) => {
              const channelCount = record.publishFiles?.filter((file) => file.kind === "channel").length ?? 0;
              const mediaCount = record.mediaFiles?.length ?? 0;
              const archiveUrl = exportPackageUrl && record.publishFiles?.length ? exportPackageUrl(record.id) : null;
              return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-exportRow", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-exportRowMain", onClick: () => onOpenProject(record.projectId), "aria-label": `\u6253\u5F00\u300A${record.title}\u300B`, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-exportRowTitle", children: record.title }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-exportRowMeta", children: [
                    "v",
                    record.version,
                    channelCount ? ` \xB7 ${channelCount} \u4E2A\u6E20\u9053` : " \xB7 \u65E7\u7248 JSON",
                    mediaCount ? ` \xB7 ${mediaCount} \u4E2A\u7D20\u6750` : "",
                    " \xB7 ",
                    relativeTime(record.createdAt)
                  ] })
                ] }),
                archiveUrl ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("a", { className: "cs-btn cs-btn--sm", href: archiveUrl, download: true, "aria-label": `\u4E0B\u8F7D\u300A${record.title}\u300B\u5B8C\u6574\u53D1\u5E03\u5305`, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "download", size: 13 }),
                  " ZIP"
                ] }) : null
              ] }, record.id);
            }) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-overEmpty", children: "\u8FD8\u6CA1\u6709\u53D1\u5E03\u5305" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "cs-overviewBlock", "aria-label": "\u6700\u8FD1\u52A8\u6001", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-listHead", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u6700\u8FD1\u52A8\u6001" }) }),
            activities.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-overviewActivityList", children: activities.map((activity) => {
              const body = /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-overviewActivityIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: ACTIVITY_ICONS[activity.kind] ?? "info", size: 13 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-overviewActivityText", title: activity.text, children: previewText(activity.text, 42) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-overviewActivityTime", children: relativeTime(activity.at) })
              ] });
              return activity.projectId && projects.some((project) => project.id === activity.projectId) ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-overviewActivity cs-overviewActivity--link", onClick: () => onOpenProject(activity.projectId), children: body }, activity.id) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-overviewActivity", children: body }, activity.id);
            }) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-overEmpty", children: "\u6682\u65E0\u52A8\u6001" })
          ] })
        ] })
      ] });
    }
    function ContentListPage({ snapshot, onOpenProject, onNewProject }) {
      const projects = snapshot.projects;
      const [filter, setFilter] = useState("all");
      const [channelFilter, setChannelFilter] = useState("all");
      const [query, setQuery] = useState("");
      const normalized = query.trim().toLowerCase();
      const counts = { all: projects.length };
      for (const option of STATUS_FILTERS) {
        if (option.value !== "all") counts[option.value] = projects.filter((project) => project.status === option.value).length;
      }
      const visible = projects.filter((project) => (filter === "all" || project.status === filter) && (channelFilter === "all" || project.channelIds.includes(channelFilter)) && (!normalized || `${project.title}
${project.brief}
${project.angle}`.toLowerCase().includes(normalized))).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-page", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          PageHeading,
          {
            title: "\u5185\u5BB9\u5E93",
            actions: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: onNewProject, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "plus", size: 16 }),
              " \u65B0\u5EFA\u9009\u9898"
            ] })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-filterBar", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-searchBox", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-searchIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "search", size: 15 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "input",
              {
                className: "cs-searchInput",
                type: "search",
                value: query,
                onChange: (event) => setQuery(event.target.value),
                placeholder: "\u641C\u7D22\u5185\u5BB9",
                "aria-label": "\u641C\u7D22\u5185\u5BB9"
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-contentControls", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              className: "cs-select cs-channelFilter",
              value: channelFilter,
              onChange: (event) => setChannelFilter(event.target.value),
              "aria-label": "\u6309\u6E20\u9053\u7B5B\u9009",
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "all", children: "\u5168\u90E8\u6E20\u9053" }),
                snapshot.channels.map((channel) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: channel.id, children: channel.name }, channel.id))
              ]
            }
          ) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-filterBar cs-filterBar--pills", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-filterPills", role: "group", "aria-label": "\u6309\u72B6\u6001\u7B5B\u9009", children: STATUS_FILTERS.map((option) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            type: "button",
            className: `cs-filterPill${filter === option.value ? " cs-filterPill--active" : ""}`,
            onClick: () => setFilter(option.value),
            "aria-pressed": filter === option.value,
            children: [
              option.label,
              " ",
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-filterCount", children: counts[option.value] ?? 0 })
            ]
          },
          option.value
        )) }) }),
        visible.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("section", { className: "cs-projectList", "aria-label": "\u5185\u5BB9\u5217\u8868", children: visible.map((project) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ProjectRowBig, { project, channels: snapshot.channels, onOpen: onOpenProject }, project.id)) }) : projects.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-empty", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "search", size: 21 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-emptyTitle", children: "\u6CA1\u6709\u627E\u5230\u5339\u914D\u7684\u5185\u5BB9" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              className: "cs-btn",
              onClick: () => {
                setFilter("all");
                setChannelFilter("all");
                setQuery("");
              },
              children: "\u6E05\u9664\u7B5B\u9009"
            }
          )
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-empty", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "file", size: 21 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-emptyTitle", children: "\u5185\u5BB9\u5E93\u8FD8\u662F\u7A7A\u7684" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: onNewProject, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "plus", size: 15 }),
            " \u65B0\u5EFA\u7B2C\u4E00\u7BC7\u5185\u5BB9"
          ] })
        ] })
      ] });
    }
    function NewProjectModal({ snapshot, onClose, onCreated, runAction }) {
      const channels = snapshot.channels;
      const workflows = snapshot.workflows ?? [];
      const defaultChannels = channels.some((channel) => channel.id === "xiaohongshu") ? ["xiaohongshu"] : channels[0] ? [channels[0].id] : [];
      const [title, setTitle] = useState("");
      const [brief, setBrief] = useState("");
      const [angle, setAngle] = useState("");
      const [selected, setSelected] = useState(defaultChannels);
      const [workflowId, setWorkflowId] = useState(workflows[0]?.id ?? "");
      const [working, setWorking] = useState(false);
      const [createdId, setCreatedId] = useState("");
      function toggleChannel(id) {
        setSelected((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
      }
      async function submit() {
        if (working) return;
        if (createdId) {
          onCreated(createdId);
          return;
        }
        if (!title.trim()) return;
        if (!selected.length) return;
        setWorking(true);
        const created = await runAction("project.create", {
          title,
          brief,
          angle,
          channelIds: selected,
          ...workflowId ? { workflowId } : {}
        });
        if (!created) {
          setWorking(false);
          return;
        }
        const projectId = created.result?.projectId;
        if (!projectId) {
          setWorking(false);
          return;
        }
        const generated = await runAction("project.generate", { projectId }, "\u5DF2\u751F\u6210\uFF0C\u7B49\u5F85\u4F60\u5BA1\u9605\u3002");
        if (!generated) {
          setCreatedId(projectId);
          setWorking(false);
          return;
        }
        onCreated(projectId);
      }
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        Modal,
        {
          title: "\u65B0\u5EFA\u9009\u9898",
          onClose,
          onSubmit: submit,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, disabled: working, children: createdId ? "\u5173\u95ED" : "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "submit", className: "cs-btn cs-btn--primary", disabled: working || !createdId && (!title.trim() || !selected.length), children: [
              working ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-spinner", style: { width: 14, height: 14 } }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: createdId ? "arrowRight" : "sparkle", size: 15 }),
              working ? "\u751F\u6210\u4E2D\u2026" : createdId ? "\u6253\u5F00\u9009\u9898" : "\u521B\u5EFA\u5E76\u751F\u6210"
            ] })
          ] }),
          children: createdId ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-modalNotice", role: "status", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-modalNoticeTitle", children: "\u9009\u9898\u5DF2\u4FDD\u5B58" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-modalNoticeText", children: "\u521D\u7A3F\u5C1A\u672A\u751F\u6210\u3002\u6253\u5F00\u9009\u9898\u540E\uFF0C\u53EF\u4EE5\u68C0\u67E5\u6A21\u578B\u914D\u7F6E\u5E76\u91CD\u65B0\u751F\u6210\u3002" })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u6807\u9898" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "input",
                {
                  className: "cs-input",
                  value: title,
                  maxLength: 120,
                  onChange: (event) => setTitle(event.target.value),
                  placeholder: "\u8FD9\u4E2A\u9009\u9898\u60F3\u8BB2\u4EC0\u4E48",
                  "aria-label": "\u9009\u9898\u6807\u9898"
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u5185\u5BB9\u7B80\u62A5" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "textarea",
                {
                  className: "cs-textarea",
                  value: brief,
                  onChange: (event) => setBrief(event.target.value),
                  placeholder: "\u4F60\u770B\u5230\u4E86\u4EC0\u4E48\uFF1F\u60F3\u56DE\u7B54\u4EC0\u4E48\u95EE\u9898\uFF1F",
                  "aria-label": "\u5185\u5BB9\u7B80\u62A5",
                  style: { minHeight: 120 }
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u6838\u5FC3\u89D2\u5EA6\uFF08\u53EF\u9009\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "input",
                {
                  className: "cs-input",
                  value: angle,
                  onChange: (event) => setAngle(event.target.value),
                  placeholder: "\u4E00\u53E5\u8BDD\u8BF4\u51FA\u4F60\u7684\u5224\u65AD",
                  "aria-label": "\u6838\u5FC3\u89D2\u5EA6"
                }
              )
            ] }),
            workflows.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u521B\u4F5C\u6D41" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "select",
                {
                  className: "cs-select",
                  value: workflowId,
                  onChange: (event) => setWorkflowId(event.target.value),
                  "aria-label": "\u521B\u4F5C\u6D41",
                  children: workflows.map((workflow) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("option", { value: workflow.id, children: [
                    workflow.name,
                    " \xB7 v",
                    workflow.revision
                  ] }, workflow.id))
                }
              )
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u53D1\u5E03\u6E20\u9053" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-choiceRow", children: channels.map((channel) => {
                const active = selected.includes(channel.id);
                return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                  "label",
                  {
                    className: `cs-choice${active ? " cs-choice--active" : ""}`,
                    style: { "--cs-tone": channel.color },
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        "input",
                        {
                          type: "checkbox",
                          checked: active,
                          onChange: () => toggleChannel(channel.id),
                          "aria-label": `\u9009\u62E9${channel.name}`
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-choiceLabel", children: channel.name }),
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-choiceDesc", children: channel.format })
                      ] })
                    ]
                  },
                  channel.id
                );
              }) })
            ] })
          ] })
        }
      );
    }
    function MasterEditModal({ project, onClose, runAction }) {
      const [title, setTitle] = useState(project.title);
      const [brief, setBrief] = useState(project.brief);
      const [thesis, setThesis] = useState(project.master.thesis);
      const [body, setBody] = useState(project.master.body);
      async function submit() {
        const response = await runAction("project.updateMaster", {
          projectId: project.id,
          title,
          brief,
          thesis,
          body
        }, "\u6BCD\u7A3F\u5DF2\u66F4\u65B0\uFF0C\u9700\u8981\u91CD\u65B0\u5BA1\u7A3F\u5E76\u4EBA\u5DE5\u786E\u8BA4\u3002");
        if (response) onClose();
      }
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        Modal,
        {
          title: "\u7F16\u8F91\u6BCD\u7A3F",
          subtitle: "\u4FDD\u5B58\u540E\u6240\u6709\u6E20\u9053\u7A3F\u9700\u91CD\u65B0\u751F\u6210\u5E76\u786E\u8BA4",
          onClose,
          onSubmit: submit,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "submit", className: "cs-btn cs-btn--primary", children: "\u4FDD\u5B58\u6BCD\u7A3F" })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u6807\u9898" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { className: "cs-input", value: title, maxLength: 120, onChange: (event) => setTitle(event.target.value), "aria-label": "\u6BCD\u7A3F\u6807\u9898" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u5185\u5BB9\u7B80\u62A5" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { className: "cs-textarea", value: brief, onChange: (event) => setBrief(event.target.value), "aria-label": "\u6BCD\u7A3F\u7B80\u62A5", style: { minHeight: 86 } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u6838\u5FC3\u5224\u65AD" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { className: "cs-textarea", value: thesis, onChange: (event) => setThesis(event.target.value), "aria-label": "\u6BCD\u7A3F\u6838\u5FC3\u5224\u65AD", style: { minHeight: 70 } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u6BCD\u7A3F\u6B63\u6587" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { className: "cs-textarea", value: body, onChange: (event) => setBody(event.target.value), "aria-label": "\u6BCD\u7A3F\u6B63\u6587", style: { minHeight: 230 } })
            ] })
          ]
        }
      );
    }
    function VariantEditModal({ project, variant, channel, onClose, runAction }) {
      const [title, setTitle] = useState(variant.title);
      const [body, setBody] = useState(variant.body);
      const [hashtags, setHashtags] = useState(variant.hashtags.join(" "));
      async function submit() {
        const response = await runAction("project.updateVariant", {
          projectId: project.id,
          variantId: variant.id,
          title,
          body,
          hashtags: hashtags.split(/[\s,，]+/).filter(Boolean)
        }, "\u6E20\u9053\u7A3F\u5DF2\u66F4\u65B0\uFF0C\u9700\u8981\u91CD\u65B0\u5BA1\u7A3F\u5E76\u4EBA\u5DE5\u786E\u8BA4\u3002");
        if (response) onClose();
      }
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        Modal,
        {
          title: `\u7F16\u8F91\u300C${channel.name}\u300D\u6E20\u9053\u7A3F`,
          subtitle: "\u53EA\u6539\u5F53\u524D\u6E20\u9053\uFF0C\u4FDD\u5B58\u540E\u9700\u91CD\u65B0\u786E\u8BA4",
          onClose,
          onSubmit: submit,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "submit", className: "cs-btn cs-btn--primary", children: "\u4FDD\u5B58\u6E20\u9053\u7A3F" })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-modalSummary", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-modalSummaryTitle", children: [
                channel.name,
                " \xB7 ",
                channel.format
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-modalSummaryMeta", children: channel.context })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u6807\u9898" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { className: "cs-input", value: title, onChange: (event) => setTitle(event.target.value), "aria-label": "\u6E20\u9053\u7A3F\u6807\u9898" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u6B63\u6587" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { className: "cs-textarea", value: body, onChange: (event) => setBody(event.target.value), "aria-label": "\u6E20\u9053\u7A3F\u6B63\u6587", style: { minHeight: 260 } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u8BDD\u9898\u6807\u7B7E" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { className: "cs-input", value: hashtags, onChange: (event) => setHashtags(event.target.value), placeholder: "\u7528\u7A7A\u683C\u6216\u9017\u53F7\u5206\u9694", "aria-label": "\u6E20\u9053\u7A3F\u8BDD\u9898\u6807\u7B7E" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldHint", children: "\u4FDD\u5B58\u65F6\u4F1A\u81EA\u52A8\u8865\u9F50 # \u524D\u7F00\u3002" })
            ] })
          ]
        }
      );
    }
    function ApproveModal({ project, onClose, runAction }) {
      const [note, setNote] = useState("");
      async function submit() {
        const response = await runAction("project.approve", { projectId: project.id, note }, "\u5DF2\u786E\u8BA4\u5F53\u524D\u7248\u672C\uFF0C\u53EF\u4EE5\u5BFC\u51FA\u3002");
        if (response) onClose();
      }
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        Modal,
        {
          title: "\u786E\u8BA4\u5F53\u524D\u7248\u672C",
          subtitle: "\u786E\u8BA4\u7ED1\u5B9A\u5F53\u524D\u6807\u9898\u3001\u6BCD\u7A3F\u4E0E\u6E20\u9053\u7A3F",
          onClose,
          onSubmit: submit,
          footer: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, children: "\u518D\u68C0\u67E5\u4E00\u4E0B" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "submit", className: "cs-btn cs-btn--primary", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "shield", size: 15 }),
              " \u786E\u8BA4\u901A\u8FC7\u5E76\u9501\u5B9A\u7248\u672C"
            ] })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-modalSummary", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-modalSummaryTitle", children: project.title }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-modalSummaryMeta", children: [
                project.variants.length,
                " \u7BC7\u6E20\u9053\u7A3F \xB7 \u81EA\u52A8\u5BA1\u7A3F",
                issueBadge(project.review),
                " \xB7 \u786E\u8BA4\u4EBA\uFF1A\u672C\u5730\u521B\u4F5C\u8005"
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-fieldLabel", children: "\u786E\u8BA4\u5907\u6CE8\uFF08\u53EF\u9009\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "textarea",
                {
                  className: "cs-textarea",
                  value: note,
                  onChange: (event) => setNote(event.target.value),
                  placeholder: "\u53EF\u9009\uFF1A\u8BB0\u5F55\u672C\u6B21\u786E\u8BA4\u4F9D\u636E",
                  "aria-label": "\u786E\u8BA4\u5907\u6CE8",
                  style: { minHeight: 82 }
                }
              )
            ] })
          ]
        }
      );
    }
    function AssetPickerModal({ snapshot, channel, boundIds, mediaUrl, onAttach, onClose, onOpenAssets }) {
      const assets = (snapshot.media ?? []).filter((item) => item.status === "succeeded" && Boolean(item.fileName));
      const [filter, setFilter] = useState("all");
      const visible = assets.filter((item) => filter === "all" || item.capability === filter).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const counts = { all: assets.length, image: 0, video: 0, audio: 0, "3d": 0 };
      for (const asset of assets) counts[asset.capability] = (counts[asset.capability] ?? 0) + 1;
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        Modal,
        {
          title: `\u4E3A\u300C${channel.name}\u300D\u6DFB\u52A0\u7D20\u6750`,
          onClose,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, children: "\u5B8C\u6210" }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-pickerTools", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              SegmentedControl,
              {
                label: "\u6309\u7D20\u6750\u7C7B\u578B\u7B5B\u9009",
                value: filter,
                onChange: setFilter,
                options: [
                  { value: "all", label: "\u5168\u90E8", count: counts.all },
                  { value: "image", label: "\u56FE\u50CF", count: counts.image },
                  { value: "video", label: "\u89C6\u9891", count: counts.video },
                  { value: "audio", label: "\u97F3\u9891", count: counts.audio },
                  { value: "3d", label: "3D", count: counts["3d"] }
                ]
              }
            ) }),
            visible.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-pickerGrid", children: visible.map((record) => {
              const isBound = boundIds.includes(record.id);
              return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-pickerItem", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-pickerPreview", children: record.capability === "image" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { src: mediaUrl(record.id), alt: record.prompt || "\u751F\u6210\u7D20\u6750", loading: "lazy" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: record.capability === "video" ? "video" : record.capability === "audio" ? "audio" : "cube", size: 24 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-pickerInfo", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-pickerPrompt", title: record.prompt, children: previewText(record.prompt, 58) }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-pickerMeta", children: [
                    MEDIA_WORD2[record.capability],
                    " \xB7 ",
                    record.modelLabel,
                    " \xB7 ",
                    relativeTime(record.createdAt)
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "button",
                  {
                    type: "button",
                    className: `cs-btn cs-btn--sm${isBound ? "" : " cs-btn--primary"}`,
                    disabled: isBound,
                    onClick: () => onAttach(record.id),
                    "aria-label": isBound ? `\u5DF2\u6DFB\u52A0${MEDIA_WORD2[record.capability]}\u7D20\u6750` : `\u6DFB\u52A0${MEDIA_WORD2[record.capability]}\u7D20\u6750`,
                    children: isBound ? "\u5DF2\u6DFB\u52A0" : "\u6DFB\u52A0"
                  }
                )
              ] }, record.id);
            }) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-empty", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "image", size: 21 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-emptyTitle", children: assets.length ? "\u6CA1\u6709\u5339\u914D\u7684\u7D20\u6750" : "\u8FD8\u6CA1\u6709\u53EF\u7528\u7D20\u6750" }),
              assets.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-btn", onClick: () => setFilter("all"), children: "\u6E05\u9664\u7B5B\u9009" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: () => {
                onClose();
                onOpenAssets?.();
              }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "sparkle", size: 15 }),
                " \u53BB\u7D20\u6750\u5E93\u751F\u6210"
              ] })
            ] })
          ]
        }
      );
    }
    function ProjectDetailPage({
      snapshot,
      project,
      onBack,
      runAction,
      exportUrl,
      exportMediaUrl,
      exportPackageUrl,
      mediaUrl,
      onOpenAssets
    }) {
      const initialChannel = project.channelIds[0] ?? snapshot.channels[0]?.id ?? null;
      const [activeChannelId, setActiveChannelId] = useState(initialChannel);
      const [modal, setModal] = useState(null);
      useEffect(() => {
        if (activeChannelId && project.channelIds.includes(activeChannelId)) return;
        setActiveChannelId(project.channelIds[0] ?? snapshot.channels[0]?.id ?? null);
      }, [project.channelIds, activeChannelId, snapshot.channels]);
      const activeChannel = activeChannelId ? snapshot.channels.find((channel) => channel.id === activeChannelId) ?? null : null;
      const variant = activeChannel ? project.variants.find((item) => item.channelId === activeChannel.id) ?? null : null;
      const review = project.review;
      const errors = errorCount(review);
      const warnings = warningCount(review);
      const staleVariants = project.variants.filter((item) => item.stale);
      const exportRecord = project.exportId ? snapshot.exports.find((item) => item.id === project.exportId) ?? null : null;
      const publishFiles = exportRecord?.publishFiles ?? [];
      const channelFiles = publishFiles.filter((file) => file.kind === "channel");
      const manifestFile = publishFiles.find((file) => file.kind === "manifest");
      const stageLabels = ["\u9009\u9898\u7B80\u62A5", "\u751F\u6210\u521D\u7A3F", "\u81EA\u52A8\u5BA1\u7A3F", "\u4EBA\u5DE5\u786E\u8BA4", "\u5BFC\u51FA\u53D1\u5E03"];
      const currentStage = stageIndex(project.status);
      const attachmentList = (project.attachments ?? []).filter((item) => item.channelId === activeChannel?.id);
      const channelAssets = attachmentList.map((item) => ({ attachment: item, record: (snapshot.media ?? []).find((media) => media.id === item.mediaId) })).filter((item) => item.record && item.record.status === "succeeded" && item.record.fileName);
      const firstImageId = channelAssets.find((item) => item.record.capability === "image")?.record.id;
      const boundIds = attachmentList.map((item) => item.mediaId);
      const exportMediaFiles = exportRecord?.mediaFiles ?? [];
      const packageUrl = exportRecord && exportPackageUrl ? exportPackageUrl(exportRecord.id) : null;
      function assetSrc(mediaId) {
        return mediaUrl ? mediaUrl(mediaId) : `/creator-studio/api/media/${encodeURIComponent(mediaId)}`;
      }
      async function startGeneration() {
        await runAction("project.generate", { projectId: project.id }, "\u521D\u7A3F\u5DF2\u751F\u6210\uFF0C\u53EF\u4EE5\u5F00\u59CB\u5BA1\u9605\u3002");
      }
      async function rerunReview() {
        await runAction("project.review", { projectId: project.id }, "\u5BA1\u7A3F\u7ED3\u679C\u5DF2\u66F4\u65B0\u3002");
      }
      async function requestChanges() {
        await runAction("project.requestChanges", { projectId: project.id }, "\u5DF2\u9000\u56DE\u4FEE\u6539\uFF0C\u539F\u786E\u8BA4\u4E0D\u4F1A\u751F\u6548\u3002");
      }
      async function exportBundle() {
        await runAction("project.export", { projectId: project.id }, "\u53D1\u5E03\u5305\u5DF2\u751F\u6210\uFF0C\u53EF\u4EE5\u4E0B\u8F7D\u3002");
      }
      async function regenerateVariant() {
        if (!activeChannel) return;
        await runAction(
          "project.regenerateVariant",
          { projectId: project.id, channelId: activeChannel.id },
          `\u5DF2\u91CD\u65B0\u751F\u6210\u300C${activeChannel.name}\u300D\u6E20\u9053\u7A3F\u3002`
        );
      }
      async function addAsset(mediaId) {
        if (!activeChannel) return;
        await runAction(
          "project.attachMedia",
          { projectId: project.id, channelId: activeChannel.id, mediaId },
          "\u7D20\u6750\u5DF2\u6302\u5230\u6E20\u9053\u3002"
        );
      }
      async function removeAsset(mediaId) {
        if (!activeChannel) return;
        await runAction(
          "project.detachMedia",
          { projectId: project.id, channelId: activeChannel.id, mediaId },
          "\u7D20\u6750\u5DF2\u4ECE\u6E20\u9053\u79FB\u9664\u3002"
        );
      }
      function headerAction() {
        if (project.status === "idea") {
          return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: startGeneration, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "play", size: 15 }),
            " \u5F00\u59CB\u751F\u6210\u521D\u7A3F"
          ] });
        }
        if (project.status === "needs_changes") {
          return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn", onClick: rerunReview, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "refresh", size: 15 }),
            " \u91CD\u65B0\u5BA1\u7A3F"
          ] });
        }
        return null;
      }
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-page", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-detailHead", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-detailHeadMain", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-backBtn", onClick: onBack, "aria-label": "\u8FD4\u56DE\u5185\u5BB9\u5E93", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "arrowLeft", size: 17 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-detailTitleWrap", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { className: "cs-detailTitle", children: project.title }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-detailMeta", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(StatusBadge, { status: project.status }),
                  project.isSample ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-chip cs-chip--sm", children: "\u793A\u4F8B\u5185\u5BB9" }) : null,
                  project.channelIds.map((id) => {
                    const channel = channelFor2(snapshot.channels, id);
                    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ChannelChip, { channel, small: true }, id);
                  }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-metaText", children: [
                    "\u66F4\u65B0\u4E8E ",
                    relativeTime(project.updatedAt)
                  ] }),
                  project.generation ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-engineMeta", children: [
                    project.generation.modelLabel ?? (project.isSample ? "\u793A\u4F8B\u5185\u5BB9" : "DSH \u6A21\u578B"),
                    project.generation.workflowName ? ` \xB7 ${project.generation.workflowName}` : ""
                  ] }) : null
                ] })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-detailActions", children: headerAction() })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-stages", "aria-label": "\u5185\u5BB9\u8FDB\u5EA6", children: stageLabels.map((label, index) => {
            const state = index < currentStage ? "done" : index === currentStage ? project.status === "needs_changes" ? "error" : "active" : "waiting";
            return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `cs-stage cs-stage--${state}`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-stageInner", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-stageDot", children: state === "done" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "check", size: 12 }) : index + 1 }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-stageLabel", children: label })
              ] }),
              index < stageLabels.length - 1 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: `cs-stageLine${index < currentStage - 1 ? " cs-stageLine--done" : ""}` }) : null
            ] }, label);
          }) }),
          project.status === "idea" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "cs-card", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-cardTitle", children: "\u9009\u9898\u7B80\u62A5" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { className: "cs-viewTitle", style: { fontSize: 24, marginTop: 10 }, children: project.title }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "cs-briefBody", children: project.brief || "\u8FD8\u6CA1\u6709\u586B\u5199\u7B80\u62A5\uFF0C\u4ECD\u7136\u53EF\u4EE5\u76F4\u63A5\u751F\u6210\u4E00\u7248\u521D\u7A3F\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-masterThesis", style: { marginTop: 18 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-quoteBar" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-masterThesisText", children: project.angle || "\u8FD8\u6CA1\u6709\u586B\u5199\u6838\u5FC3\u89D2\u5EA6\u3002\u53EF\u4EE5\u5728\u7F16\u8F91\u6BCD\u7A3F\u65F6\u8865\u5145\u5224\u65AD\u3002" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmActions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: startGeneration, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "play", size: 15 }),
              " \u751F\u6210\u521D\u7A3F"
            ] }) })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-detailGrid", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-mainColumn", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "cs-card", "aria-label": "\u6BCD\u7A3F", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-cardHeader", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-cardTitleGroup", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-cardTitle", children: "\u6BCD\u7A3F" }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: () => setModal("master"), children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "edit", size: 14 }),
                    " \u7F16\u8F91\u6BCD\u7A3F"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-masterThesis", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-quoteBar" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-masterThesisText", children: project.master.thesis || "\u8FD8\u6CA1\u6709\u6838\u5FC3\u5224\u65AD\u3002" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-masterBody", children: project.master.body || "\u8FD8\u6CA1\u6709\u6BCD\u7A3F\u6B63\u6587\u3002" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-sourceList", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-sourceTitle", children: "\u6765\u6E90\u5361" }),
                  project.master.sources.length ? project.master.sources.map((source) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-sourceCard", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-sourceIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "search", size: 13 }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-sourceName", children: source.title }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-sourceNote", children: source.note }),
                      source.url ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("a", { className: "cs-sourceNote cs-sourceUrl", href: source.url, target: "_blank", rel: "noreferrer noopener", children: source.url }) : null
                    ] })
                  ] }, source.id)) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-smallNote", children: "\u8FD8\u6CA1\u6709\u6765\u6E90\u5361\u3002" })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "cs-card", "aria-label": "\u6E20\u9053\u7A3F", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-channelTabs", role: "tablist", "aria-label": "\u9009\u62E9\u6E20\u9053\u7A3F", children: project.variants.map((item) => {
                  const channel = channelFor2(snapshot.channels, item.channelId);
                  const active = item.channelId === activeChannelId;
                  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                    "button",
                    {
                      type: "button",
                      role: "tab",
                      "aria-selected": active,
                      className: `cs-channelTab${active ? " cs-channelTab--active" : ""}`,
                      style: { "--cs-tone": channel.color },
                      onClick: () => setActiveChannelId(item.channelId),
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-channelDot" }),
                        " ",
                        channel.name,
                        item.stale ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-staleTag", children: "\u9700\u66F4\u65B0" }) : null
                      ]
                    },
                    item.channelId
                  );
                }) }),
                variant && activeChannel ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-variantHead", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { className: "cs-variantTitle", children: variant.title || "\u8FD8\u6CA1\u6709\u6807\u9898" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-variantActions", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: regenerateVariant, children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "refresh", size: 14 }),
                        " \u91CD\u65B0\u751F\u6210"
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: () => setModal("variant"), children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "edit", size: 14 }),
                        " \u7F16\u8F91"
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-variantBody", children: variant.body || "\u8FD8\u6CA1\u6709\u6B63\u6587\u3002" }),
                  variant.hashtags.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-hashtags", children: variant.hashtags.map((hashtag) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-hashtag", children: hashtag }, hashtag)) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-smallNote", children: "\u8FD8\u6CA1\u6709\u6DFB\u52A0\u8BDD\u9898\u6807\u7B7E\u3002" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-smallNote", children: [
                    activeChannel.platform,
                    " \xB7 ",
                    activeChannel.format
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-channelAssets", "aria-label": "\u6E20\u9053\u7D20\u6750", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-channelAssetsHead", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-channelAssetsTitle", children: [
                        "\u6E20\u9053\u7D20\u6750",
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-attachmentCount", children: channelAssets.length })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: () => setModal("assets"), children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "plus", size: 13 }),
                        " \u6DFB\u52A0\u7D20\u6750"
                      ] })
                    ] }),
                    channelAssets.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-attachmentGrid", children: channelAssets.map(({ record }) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-attachment", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-attachmentThumb", children: record.capability === "image" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { src: assetSrc(record.id), alt: record.prompt || "\u6E20\u9053\u7D20\u6750", loading: "lazy" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: record.capability === "video" ? "video" : record.capability === "audio" ? "audio" : "cube", size: 19 }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-attachmentBody", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-attachmentName", title: record.prompt, children: record.prompt }),
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-attachmentMeta", children: record.id === firstImageId ? `\u9996\u56FE \xB7 ${MEDIA_WORD2[record.capability]}` : MEDIA_WORD2[record.capability] })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        "button",
                        {
                          type: "button",
                          className: "cs-iconButton cs-attachmentRemove",
                          onClick: () => removeAsset(record.id),
                          "aria-label": `\u79FB\u9664\u7D20\u6750\uFF1A${record.prompt}`,
                          title: "\u79FB\u9664\u7D20\u6750",
                          children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "close", size: 13 })
                        }
                      )
                    ] }, record.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-attachmentEmpty", onClick: () => setModal("assets"), children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "image", size: 15 }),
                      " \u672A\u6302\u8F7D\u7D20\u6750"
                    ] })
                  ] })
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-empty", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "file", size: 21 }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-emptyTitle", children: "\u8FD9\u4E2A\u6E20\u9053\u8FD8\u6CA1\u6709\u6E20\u9053\u7A3F" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-emptyText", children: "\u8FD4\u56DE\u6BCD\u7A3F\u540E\u91CD\u65B0\u751F\u6210\uFF0C\u6216\u4E3A\u5F53\u524D\u6E20\u9053\u8865\u4E00\u7BC7\u5185\u5BB9\u3002" })
                ] })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("aside", { className: "cs-sideColumn", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "cs-card", "aria-label": "\u5BA1\u7A3F\u7ED3\u679C", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-cardHeader", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-cardTitleGroup", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-cardTitle", children: "\u89C4\u5219\u5BA1\u7A3F" }) }) }),
                review ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-reviewTop", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ScoreRing, { score: review.score }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-reviewSummary", children: errors ? `${errors} \u4E2A\u786C\u95EE\u9898\u5F85\u89E3\u51B3` : warnings ? "\u786C\u95EE\u9898\u5DF2\u6E05\u96F6" : "\u5168\u90E8\u68C0\u67E5\u901A\u8FC7" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-reviewSub", children: [
                        issueBadge(review),
                        " \xB7 ",
                        relativeTime(review.reviewedAt)
                      ] })
                    ] })
                  ] }),
                  review.issues.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-issueList", children: review.issues.map((issue) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `cs-issue cs-issue--${issue.level}`, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-issueHead", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: issue.channelId ? channelFor2(snapshot.channels, issue.channelId).name : "\u6BCD\u7A3F" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: issue.level === "error" ? "\u786C\u95EE\u9898" : "\u5EFA\u8BAE" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-issueMsg", children: issue.message }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-issueSuggestion", children: issue.suggestion })
                  ] }, issue.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-emptyIssues", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-issueCheck", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "check", size: 13 }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { fontSize: 13, fontWeight: 500 }, children: "\u6CA1\u6709\u786C\u95EE\u9898\uFF0C\u4E5F\u6CA1\u6709\u989D\u5916\u63D0\u9192\u3002" }) })
                  ] }),
                  project.status !== "approved" && project.status !== "exported" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmActions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: rerunReview, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "refresh", size: 14 }),
                    " \u91CD\u65B0\u5BA1\u7A3F"
                  ] }) }) : null
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-empty", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "shield", size: 21 }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-emptyTitle", children: "\u8FD8\u6CA1\u6709\u5BA1\u7A3F\u7ED3\u679C" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-emptyText", children: "\u751F\u6210\u521D\u7A3F\u540E\u4F1A\u81EA\u52A8\u8FD0\u884C\u786E\u5B9A\u6027\u68C0\u67E5\u3002" })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "cs-card", "aria-label": "\u786E\u8BA4\u4E0E\u5BFC\u51FA", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-cardHeader", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-cardTitleGroup", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-cardTitle", children: "\u786E\u8BA4\u4E0E\u5BFC\u51FA" }) }) }),
                project.status === "in_review" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmLabel", children: "\u4E0B\u4E00\u6B65" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmTitle", children: "\u7B49\u5F85\u4F60\u786E\u8BA4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-confirmActions", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: () => setModal("approve"), children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "shield", size: 15 }),
                      " \u786E\u8BA4\u901A\u8FC7"
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-btn cs-btn--subtle", onClick: requestChanges, children: "\u9000\u56DE\u4FEE\u6539" })
                  ] })
                ] }) : null,
                project.status === "needs_changes" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmLabel", children: "\u4E0B\u4E00\u6B65" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmTitle", children: staleVariants.length ? "\u6E20\u9053\u7A3F\u9700\u8981\u66F4\u65B0" : "\u8FD8\u6709\u5185\u5BB9\u5F85\u4FEE\u6539" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmText", children: staleVariants.length ? `${staleVariants.length} \u7BC7\u6E20\u9053\u7A3F\u9700\u91CD\u65B0\u751F\u6210` : errors ? `${errors} \u4E2A\u786C\u95EE\u9898\u5F85\u5904\u7406` : "\u4FEE\u6539\u540E\u91CD\u65B0\u5BA1\u7A3F" }),
                  staleVariants.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmActions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: () => setActiveChannelId(staleVariants[0].channelId), children: "\u5B9A\u4F4D\u8FC7\u671F\u6E20\u9053" }) }) : null,
                  project.review && !errors ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmActions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: rerunReview, children: "\u91CD\u65B0\u5BA1\u7A3F" }) }) : null
                ] }) : null,
                (project.status === "approved" || project.status === "exported") && project.approval ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-approvalBox", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-approvalBy", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "shield", size: 14 }),
                    " \u5DF2\u7531 ",
                    project.approval.by,
                    " \u786E\u8BA4"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-approvalNote", children: [
                    relativeTime(project.approval.at),
                    project.approval.note ? ` \xB7 \u201C${project.approval.note}\u201D` : ""
                  ] })
                ] }) : null,
                project.status === "approved" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmActions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: exportBundle, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "download", size: 15 }),
                  " \u5BFC\u51FA\u53D1\u5E03\u5305"
                ] }) }) : null,
                project.status === "exported" ? exportRecord ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-exportBox", children: publishFiles.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-exportName", children: [
                    "\u53D1\u5E03\u5305 v",
                    exportRecord.version
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-exportMeta", children: [
                    channelFiles.length,
                    " \u4E2A\u6E20\u9053 \xB7 ",
                    exportMediaFiles.length,
                    " \u4E2A\u7D20\u6750 \xB7 ",
                    relativeTime(exportRecord.createdAt)
                  ] }),
                  packageUrl ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                    "a",
                    {
                      className: "cs-btn cs-btn--primary cs-publishZip",
                      href: packageUrl,
                      download: true,
                      "aria-label": "\u4E0B\u8F7D\u5B8C\u6574\u53D1\u5E03\u5305 ZIP",
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "download", size: 15 }),
                        " \u4E0B\u8F7D\u5B8C\u6574\u53D1\u5E03\u5305"
                      ]
                    }
                  ) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-publishList", children: [
                    channelFiles.map((file) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-publishGroup", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                        "a",
                        {
                          className: "cs-publishFile",
                          href: exportUrl(exportRecord.id, file.key),
                          download: true,
                          "aria-label": `\u4E0B\u8F7D${file.label}\u53D1\u5E03\u7A3F TXT`,
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-publishFileMain", children: [
                              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "file", size: 14 }),
                              " ",
                              file.label
                            ] }),
                            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-publishFileMeta", children: [
                              "TXT \xB7 ",
                              file.bytes,
                              " B"
                            ] })
                          ]
                        }
                      ),
                      exportMediaFiles.filter((media) => media.channelId === file.key).map((media) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                        "a",
                        {
                          className: "cs-publishMediaFile",
                          href: exportMediaUrl ? exportMediaUrl(exportRecord.id, media.key) : "#",
                          download: true,
                          "aria-label": `\u4E0B\u8F7D${file.label}${MEDIA_WORD2[media.capability]}\u7D20\u6750 ${media.fileName}`,
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
                              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: media.capability === "image" ? "image" : media.capability === "video" ? "video" : media.capability === "audio" ? "audio" : "cube", size: 13 }),
                              " ",
                              MEDIA_WORD2[media.capability]
                            ] }),
                            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-publishMediaBytes", children: [
                              media.bytes,
                              " B"
                            ] })
                          ]
                        },
                        media.key
                      ))
                    ] }, file.key)),
                    manifestFile ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                      "a",
                      {
                        className: "cs-publishFile cs-publishFile--manifest",
                        href: exportUrl(exportRecord.id, manifestFile.key),
                        download: true,
                        "aria-label": "\u4E0B\u8F7D\u53D1\u5E03\u6E05\u5355 TXT",
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-publishFileMain", children: [
                            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "file", size: 14 }),
                            " ",
                            manifestFile.label
                          ] }),
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-publishFileMeta", children: [
                            "TXT \xB7 ",
                            manifestFile.bytes,
                            " B"
                          ] })
                        ]
                      }
                    ) : null
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { className: "cs-audit", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("summary", { children: "\u7248\u672C\u6821\u9A8C\u8BB0\u5F55\uFF08JSON\uFF09" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-auditBody", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                        exportRecord.fileName,
                        " \xB7 ",
                        exportRecord.bytes,
                        " B \xB7 sha256 ",
                        exportRecord.hash.slice(0, 12),
                        "\u2026"
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("a", { className: "cs-auditLink", href: exportUrl(exportRecord.id), download: true, children: "\u4E0B\u8F7D JSON \u6821\u9A8C\u5305" })
                    ] })
                  ] })
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-exportName", children: [
                    "\u65E7\u7248\u5BFC\u51FA v",
                    exportRecord.version
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-exportMeta", children: [
                    "JSON \u6821\u9A8C\u8BB0\u5F55 \xB7 ",
                    exportRecord.bytes,
                    " B \xB7 ",
                    relativeTime(exportRecord.createdAt)
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmActions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("a", { className: "cs-btn cs-btn--primary", href: exportUrl(exportRecord.id), download: true, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "download", size: 15 }),
                    " \u4E0B\u8F7D JSON \u6821\u9A8C\u5305"
                  ] }) })
                ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-confirmText", children: "\u5BFC\u51FA\u8BB0\u5F55\u7F3A\u5931" }) : null
              ] })
            ] })
          ] })
        ] }),
        modal === "master" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MasterEditModal, { project, onClose: () => setModal(null), runAction }) : null,
        modal === "variant" && variant && activeChannel ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(VariantEditModal, { project, variant, channel: activeChannel, onClose: () => setModal(null), runAction }) : null,
        modal === "approve" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ApproveModal, { project, onClose: () => setModal(null), runAction }) : null,
        modal === "assets" && activeChannel ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          AssetPickerModal,
          {
            snapshot,
            channel: activeChannel,
            boundIds,
            mediaUrl: assetSrc,
            onAttach: addAsset,
            onClose: () => setModal(null),
            onOpenAssets
          }
        ) : null
      ] });
    }
    return {
      OverviewPage,
      ContentListPage,
      ProjectDetailPage,
      NewProjectModal,
      MasterEditModal,
      VariantEditModal,
      ApproveModal,
      STATUS_FILTERS
    };
  }

  // src/client/pages-studio.tsx
  var import_jsx_runtime3 = __toESM(require_jsx_runtime(), 1);
  var MEDIA_WORD = { image: "\u56FE\u50CF", video: "\u89C6\u9891", audio: "\u97F3\u9891", "3d": "3D" };
  var MEDIA_SPEC_LINE = {
    image: "2K \xB7 PNG \xB7 \u65E0\u6C34\u5370 \xB7 \u81EA\u52A8\u5165\u5E93",
    video: "720p \xB7 16:9 \xB7 5 \u79D2 \xB7 \u81EA\u52A8\u5165\u5E93",
    audio: "WAV \xB7 \u53EF\u586B\u97F3\u8272\u3001\u8BED\u6C14\u4E0E\u6717\u8BFB\u8981\u6C42",
    "3d": "medium \xB7 OBJ / ZIP \xB7 \u9700\u516C\u7F51\u56FE\u7247 URL"
  };
  function createStudioPages(React, core) {
    const { useState, useEffect } = React;
    const {
      Icon,
      Badge,
      RoleAvatar,
      ChannelChip,
      SegmentedControl,
      Switch,
      PageHeading,
      Modal,
      channelFor: channelFor2,
      stableContentOf: stableContentOf2,
      isSkillDraftChanged: isSkillDraftChanged2
    } = core;
    function roleName(roles, id) {
      return roles.find((role) => role.id === id)?.name ?? "\u672A\u7ED1\u5B9A\u5C97\u4F4D";
    }
    function executionEnvironments(snapshot) {
      const catalog = snapshot?.executionCatalog;
      return catalog?.environments?.length ? catalog.environments : [{
        id: DSH_ENVIRONMENT_ID,
        name: "DSH",
        kind: "dsh",
        available: false,
        agents: [],
        defaultAgentId: null,
        message: "\u672A\u8FDE\u63A5 DSH Agent \u76EE\u5F55\u3002"
      }];
    }
    function executionLabel(role, snapshot) {
      const environment = executionEnvironments(snapshot).find((item) => item.id === role.execution.environmentId);
      const agent = role.execution.agentId ? environment?.agents.find((item) => item.id === role.execution.agentId) : environment?.agents.find((item) => item.id === environment.defaultAgentId);
      return {
        environmentName: environment?.name ?? role.execution.environmentId,
        agentName: role.execution.agentId ? agent?.name ?? role.execution.agentId : agent ? `\u9ED8\u8BA4 \xB7 ${agent.name}` : "\u73AF\u5883\u9ED8\u8BA4 Agent",
        available: environment?.available ?? false,
        environment
      };
    }
    function roleFlowLabel(roles, roleId, snapshot) {
      const role = roles.find((item) => item.id === roleId);
      return role ? `${role.name} \xB7 ${executionLabel(role, snapshot).environmentName}` : "\u672A\u7ED1\u5B9A\u5C97\u4F4D";
    }
    function FlowsPage({ snapshot, onOpenProject, onNewProject, runAction }) {
      const workflows = snapshot.workflows ?? [];
      const [selectedId, setSelectedId] = useState(workflows[0]?.id ?? "");
      const current = workflows.find((workflow) => workflow.id === selectedId) ?? workflows[0];
      const [draft, setDraft] = useState(current ? JSON.parse(JSON.stringify(current)) : null);
      const [stepKind, setStepKind] = useState(workflows[0]?.steps[0]?.kind ?? "research");
      const [saving, setSaving] = useState(false);
      useEffect(() => {
        if (!current) return;
        setDraft(JSON.parse(JSON.stringify(current)));
        setSaving(false);
        if (!current.steps.some((step) => step.kind === stepKind)) setStepKind(current.steps[0]?.kind ?? "research");
      }, [current?.id, current?.revision]);
      const runs = [...snapshot.runs].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
      const roles = snapshot.roles;
      const activeStep = draft?.steps.find((step) => step.kind === stepKind) ?? draft?.steps[0];
      const activeIndex = activeStep ? draft.steps.findIndex((step) => step.kind === activeStep.kind) : -1;
      const activeRole = activeStep?.roleId ? roles.find((role) => role.id === activeStep.roleId) : void 0;
      const activeExecution = activeRole ? executionLabel(activeRole, snapshot) : void 0;
      const activeSkills = activeRole ? activeRole.skillIds.map((id) => snapshot.skills.find((skill) => skill.id === id)).filter(Boolean) : [];
      const dirty = Boolean(draft && current && JSON.stringify(draft) !== JSON.stringify(current));
      function editStep(kind, patch) {
        setDraft((previous) => previous ? { ...previous, steps: previous.steps.map((step) => step.kind === kind ? { ...step, ...patch } : step) } : previous);
      }
      async function saveWorkflow() {
        if (!draft || !dirty || saving || !runAction) return;
        setSaving(true);
        const response = await runAction("workflow.save", {
          workflowId: draft.id,
          name: draft.name,
          description: draft.description,
          steps: draft.steps
        }, "\u521B\u4F5C\u6D41\u5DF2\u4FDD\u5B58\u3002");
        if (!response) setSaving(false);
      }
      async function createWorkflow() {
        if (!runAction || saving || !current) return;
        setSaving(true);
        const response = await runAction("workflow.create", { fromWorkflowId: current.id }, "\u5DF2\u590D\u5236\u4E3A\u65B0\u7684\u521B\u4F5C\u6D41\u3002");
        if (response?.result?.workflowId) setSelectedId(response.result.workflowId);
        if (!response) setSaving(false);
      }
      async function deleteWorkflow() {
        if (!runAction || saving || !current || workflows.length <= 1) return;
        setSaving(true);
        const response = await runAction("workflow.delete", { workflowId: current.id }, "\u521B\u4F5C\u6D41\u5DF2\u5220\u9664\u3002");
        if (response) {
          const next = (response.snapshot.workflows ?? [])[0];
          setSelectedId(next?.id ?? "");
        }
        if (!response) setSaving(false);
      }
      if (!draft || !current) {
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PageHeading, { title: "\u521B\u4F5C\u6D41" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyTitle", children: "\u8FD8\u6CA1\u6709\u521B\u4F5C\u6D41" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: onNewProject, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 15 }),
              " \u65B0\u5EFA\u9009\u9898"
            ] })
          ] })
        ] });
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page cs-flowPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          PageHeading,
          {
            title: "\u521B\u4F5C\u6D41",
            actions: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn", onClick: onNewProject, children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 15 }),
                " \u65B0\u5EFA\u9009\u9898"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: saveWorkflow, disabled: !dirty || saving || !runAction, children: saving ? "\u4FDD\u5B58\u4E2D\u2026" : dirty ? "\u4FDD\u5B58\u6D41\u7A0B" : "\u5DF2\u4FDD\u5B58" })
            ] })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "cs-flowWorkbench", "aria-label": "\u7F16\u8F91\u521B\u4F5C\u6D41", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-flowBar", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-flowPicker", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6D41\u7A0B" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "select",
                {
                  className: "cs-select cs-flowSelect",
                  value: current.id,
                  onChange: (event) => setSelectedId(event.target.value),
                  "aria-label": "\u9009\u62E9\u521B\u4F5C\u6D41",
                  children: workflows.map((workflow) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: workflow.id, children: workflow.name }, workflow.id))
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "button",
              {
                type: "button",
                className: "cs-iconBtn",
                onClick: createWorkflow,
                disabled: !runAction || saving,
                "aria-label": "\u590D\u5236\u4E3A\u65B0\u521B\u4F5C\u6D41",
                title: "\u590D\u5236\u4E3A\u65B0\u521B\u4F5C\u6D41",
                children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "copy", size: 15 })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "button",
              {
                type: "button",
                className: "cs-iconBtn",
                onClick: deleteWorkflow,
                disabled: !runAction || saving || workflows.length <= 1,
                "aria-label": "\u5220\u9664\u5F53\u524D\u521B\u4F5C\u6D41",
                title: workflows.length <= 1 ? "\u81F3\u5C11\u4FDD\u7559\u4E00\u6761\u521B\u4F5C\u6D41" : "\u5220\u9664\u5F53\u524D\u521B\u4F5C\u6D41",
                children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "trash", size: 15 })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-flowVersion", children: [
              "v",
              draft.revision,
              dirty ? " \xB7 \u672A\u4FDD\u5B58" : ""
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-flowGrid", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-flowStepsColumn", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field cs-flowNameField", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u540D\u79F0" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "input",
                  {
                    className: "cs-input cs-input--flowName",
                    value: draft.name,
                    maxLength: 60,
                    "aria-label": "\u6D41\u7A0B\u540D\u79F0",
                    onChange: (event) => setDraft((previous) => ({ ...previous, name: event.target.value }))
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowSteps", role: "group", "aria-label": "\u6D41\u7A0B\u6B65\u9AA4", children: draft.steps.map((step, index) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "button",
                {
                  type: "button",
                  className: `cs-flowStep${step.kind === activeStep?.kind ? " cs-flowStep--active" : ""}`,
                  onClick: () => setStepKind(step.kind),
                  "aria-pressed": step.kind === activeStep?.kind,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-flowStepNum", children: String(index + 1).padStart(2, "0") }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-flowStepBody", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-flowStepTitle", children: step.title }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-flowStepRole", children: step.kind === "confirm" || step.kind === "export" ? step.kind === "confirm" ? "\u4EBA\u5DE5\u95F8\u95E8" : "\u7CFB\u7EDF\u5BFC\u51FA" : step.roleId ? roleFlowLabel(roles, step.roleId, snapshot) : "\u672A\u7ED1\u5B9A\u5C97\u4F4D" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "chevronRight", size: 14 })
                  ]
                },
                step.kind
              )) })
            ] }),
            activeStep ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("aside", { className: "cs-flowInspector", "aria-label": "\u6B65\u9AA4\u8BBE\u7F6E", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowInspectorHead", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-flowStepIndex", children: [
                  "STEP ",
                  String(activeIndex + 1).padStart(2, "0")
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "cs-flowInspectorTitle", children: activeStep.title })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u6807\u9898" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "input",
                  {
                    className: "cs-input",
                    value: activeStep.title,
                    maxLength: 44,
                    "aria-label": "\u6B65\u9AA4\u6807\u9898",
                    onChange: (event) => editStep(activeStep.kind, { title: event.target.value })
                  }
                )
              ] }),
              activeStep.kind !== "confirm" && activeStep.kind !== "export" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u5C97\u4F4D" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "select",
                  {
                    className: "cs-select",
                    value: activeStep.roleId ?? "",
                    "aria-label": "\u6B65\u9AA4\u5C97\u4F4D",
                    onChange: (event) => editStep(activeStep.kind, { roleId: event.target.value || void 0 }),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: "\u4E0D\u7ED1\u5B9A\u5C97\u4F4D" }),
                      roles.map((role) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: role.id, children: role.name }, role.id))
                    ]
                  }
                )
              ] }) : null,
              activeRole && activeExecution ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-flowExecution", "aria-label": "\u8282\u70B9\u6267\u884C\u7ED1\u5B9A", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-fieldLabel", children: [
                  "\u6267\u884C\u7ED1\u5B9A\uFF08\u7EE7\u627F\u81EA\u5C97\u4F4D\u300C",
                  activeRole.name,
                  "\u300D\uFF09"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-chipRow", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "capability", size: 12 }),
                    " ",
                    activeExecution.environmentName
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "sparkle", size: 12 }),
                    " ",
                    activeExecution.agentName
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldHint", children: "\u5DE5\u4F5C\u6D41\u59CB\u7EC8\u5728 DSH \u4E2D\u8FD0\u884C\uFF1BDSH \u6309\u5C97\u4F4D\u7ED1\u5B9A\u7684\u6267\u884C\u73AF\u5883\u4E0E Agent \u8C03\u5EA6\u3002" })
              ] }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u6307\u4EE4" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "textarea",
                  {
                    className: "cs-textarea cs-flowInstruction",
                    value: activeStep.instruction,
                    "aria-label": "\u6B65\u9AA4\u6307\u4EE4",
                    onChange: (event) => editStep(activeStep.kind, { instruction: event.target.value })
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: activeStep.kind === "confirm" || activeStep.kind === "export" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "lock", size: 12 }),
                " ",
                activeStep.kind === "confirm" ? "\u4EBA\u5DE5\u786E\u8BA4\u95F8\u95E8" : "\u7CFB\u7EDF\u5BFC\u51FA\u95F8\u95E8"
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "capability", size: 12 }),
                  " \u672C\u6B65\u9AA4\u6307\u4EE4"
                ] }),
                activeRole ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "role", size: 12 }),
                  " ",
                  activeRole.name
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-chip cs-chip--sm", children: "\u672A\u7ED1\u5B9A\u5C97\u4F4D" }),
                activeSkills.map((skill) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: skill.icon, size: 12 }),
                  " ",
                  skill.name
                ] }, skill.id))
              ] }) })
            ] }) : null
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-listHead cs-runsHead", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u6700\u8FD1\u8FD0\u884C" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-countMeta", children: [
            runs.length,
            " \u6761"
          ] })
        ] }),
        runs.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-runsList", children: runs.map((run) => {
          const meta = RUN_STATUS[run.status] ?? { label: run.status, tone: "neutral", hint: "" };
          const project = snapshot.projects.find((item) => item.id === run.projectId);
          const focus = run.steps.find((step) => step.status === "active" || step.status === "error") ?? run.steps[run.steps.length - 1];
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "cs-runCard", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-runHead", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-runTitleWrap", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-runTitle", children: run.title }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-runMeta", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: relativeTime(run.updatedAt) }),
                  project ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\xB7" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                      project.channelIds.length,
                      " \u4E2A\u6E20\u9053"
                    ] })
                  ] }) : null,
                  run.workflowName ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\xB7" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: run.workflowName })
                  ] }) : null,
                  run.modelLabel ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\xB7" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: run.modelLabel })
                  ] }) : null
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: meta.tone, children: meta.label })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-runSteps", children: run.steps.map((step) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: `cs-runStep cs-runStep--${step.status}`, title: step.detail, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-runStepDot" }),
              " ",
              step.label
            ] }, step.id)) }),
            focus ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-runDetail", children: [
              focus.label,
              "\uFF1A",
              focus.detail
            ] }) : null,
            project ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-runFoot", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", {}),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-linkBtn", onClick: () => onOpenProject(run.projectId), children: [
                "\u6253\u5F00\u5185\u5BB9 ",
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "arrowRight", size: 13 })
              ] })
            ] }) : null
          ] }, run.id);
        }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-empty", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyTitle", children: "\u8FD8\u6CA1\u6709\u8FD0\u884C\u8BB0\u5F55" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: onNewProject, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 15 }),
            " \u65B0\u5EFA\u9009\u9898"
          ] })
        ] })
      ] });
    }
    function RolesPage({ snapshot, runAction }) {
      const [editing, setEditing] = useState(void 0);
      const roles = snapshot.roles;
      const workflowUsage = {};
      for (const workflow of snapshot.workflows ?? []) {
        for (const step of workflow.steps ?? []) {
          if (step.roleId) workflowUsage[step.roleId] = (workflowUsage[step.roleId] ?? 0) + 1;
        }
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          PageHeading,
          {
            title: "\u5C97\u4F4D",
            actions: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: () => setEditing(null), children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 16 }),
              " \u65B0\u5EFA\u5C97\u4F4D"
            ] })
          }
        ),
        roles.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-roleGrid", children: roles.map((role) => {
          const execution = executionLabel(role, snapshot);
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "cs-roleCard", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-roleHead", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(RoleAvatar, { role, size: "role" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-roleTitle", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-roleName", children: role.name }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-roleBrief", title: role.instructions, children: role.instructions.split("\n")[0] || "\u8FD8\u6CA1\u6709\u804C\u8D23\u4E0E\u5B9A\u4F4D" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-roleMeta cs-roleExecution", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "capability", size: 12 }),
                " ",
                execution.environmentName
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "sparkle", size: 12 }),
                " ",
                execution.agentName
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-roleMeta", children: [
              role.skillIds.slice(0, 3).map((skillId) => {
                const skill = snapshot.skills.find((item) => item.id === skillId);
                return skill ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: skill.icon, size: 12 }),
                  " ",
                  skill.name
                ] }, skillId) : null;
              }),
              role.skillIds.length > 3 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                "+",
                role.skillIds.length - 3
              ] }) : null,
              !role.skillIds.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-chip cs-chip--sm", children: "\u672A\u7ED1\u5B9A Skill" }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-roleFooter", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-roleRevision", children: [
                "v",
                role.revision,
                " \xB7 ",
                workflowUsage[role.id] ?? 0,
                " \u6B65\u6D41\u7A0B \xB7 ",
                relativeTime(role.updatedAt)
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: () => setEditing(role), children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "edit", size: 13 }),
                " \u7F16\u8F91"
              ] })
            ] })
          ] }, role.id);
        }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-empty", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "role", size: 22 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyTitle", children: "\u8FD8\u6CA1\u6709\u5C97\u4F4D" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: () => setEditing(null), children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 15 }),
            " \u65B0\u5EFA\u5C97\u4F4D"
          ] })
        ] }),
        editing !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          RoleEditorModal,
          {
            role: editing,
            skills: snapshot.skills,
            executionCatalog: snapshot.executionCatalog,
            onClose: () => setEditing(void 0),
            runAction
          },
          editing?.id ?? "new-role"
        ) : null
      ] });
    }
    function RoleEditorModal({ role, skills, executionCatalog, onClose, runAction }) {
      const [name, setName] = useState(role?.name ?? "");
      const [instructions, setInstructions] = useState(role?.instructions ?? "");
      const [selectedSkills, setSelectedSkills] = useState(role?.skillIds ?? []);
      const [environmentId, setEnvironmentId] = useState(role?.execution?.environmentId ?? DSH_ENVIRONMENT_ID);
      const [agentId, setAgentId] = useState(role?.execution?.agentId ?? "");
      const [working, setWorking] = useState(false);
      const environments = executionCatalog?.environments?.length ? executionCatalog.environments : [{
        id: DSH_ENVIRONMENT_ID,
        name: "DSH",
        kind: "dsh",
        available: false,
        agents: [],
        defaultAgentId: null,
        message: "\u672A\u8FDE\u63A5 DSH Agent \u76EE\u5F55\u3002"
      }];
      const environment = environments.find((item) => item.id === environmentId) ?? environments[0];
      const agents = environment?.agents ?? [];
      const defaultAgent = agents.find((item) => item.id === environment?.defaultAgentId);
      function toggleSkill(id) {
        setSelectedSkills((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
      }
      async function submit() {
        if (working || !name.trim() || !instructions.trim()) return;
        setWorking(true);
        const payload = {
          name,
          instructions,
          skillIds: selectedSkills,
          execution: { environmentId, agentId: agentId || null }
        };
        if (role) payload.id = role.id;
        const response = await runAction("role.save", payload, role ? "\u5C97\u4F4D\u5DF2\u66F4\u65B0\u4E3A\u65B0 revision\u3002" : "\u5C97\u4F4D\u5DF2\u521B\u5EFA\u3002");
        if (response) onClose();
        else setWorking(false);
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: role ? `\u7F16\u8F91\u5C97\u4F4D \xB7 ${role.name}` : "\u65B0\u5EFA\u5C97\u4F4D",
          subtitle: "\u4FDD\u5B58\u751F\u6210\u65B0 revision",
          onClose,
          onSubmit: submit,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "submit", className: "cs-btn cs-btn--primary", disabled: working || !name.trim() || !instructions.trim(), children: [
              working ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-spinner", style: { width: 14, height: 14 } }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "check", size: 15 }),
              working ? "\u6B63\u5728\u4FDD\u5B58\u2026" : "\u4FDD\u5B58\u5C97\u4F4D"
            ] })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u5C97\u4F4D\u540D\u79F0" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: name, onChange: (event) => setName(event.target.value), placeholder: "\u4F8B\u5982\uFF1A\u4E3B\u7F16", "aria-label": "\u5C97\u4F4D\u540D\u79F0" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-formGrid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u6267\u884C\u73AF\u5883" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "select",
                  {
                    className: "cs-select",
                    value: environmentId,
                    "aria-label": "\u5C97\u4F4D\u6267\u884C\u73AF\u5883",
                    onChange: (event) => {
                      setEnvironmentId(event.target.value);
                      setAgentId("");
                    },
                    children: environments.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: item.id, children: [
                      item.name,
                      item.available ? "" : " \xB7 \u672A\u8FDE\u63A5"
                    ] }, item.id))
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "Agent" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "select",
                  {
                    className: "cs-select",
                    value: agentId,
                    "aria-label": "\u5C97\u4F4D Agent",
                    onChange: (event) => setAgentId(event.target.value),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: defaultAgent ? `\u9ED8\u8BA4 Agent \xB7 ${defaultAgent.name}` : "\u73AF\u5883\u9ED8\u8BA4 Agent" }),
                      agents.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: item.id, disabled: Boolean(item.broken), children: [
                        item.name,
                        item.broken ? " \xB7 \u4E0D\u53EF\u7528" : ""
                      ] }, item.id)),
                      agentId && !agents.some((item) => item.id === agentId) ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: agentId, children: [
                        agentId,
                        "\uFF08\u5F53\u524D\u914D\u7F6E\uFF09"
                      ] }) : null
                    ]
                  }
                )
              ] })
            ] }),
            environment?.message || !environment?.available ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: environment?.message ?? "\u5F53\u524D\u6267\u884C\u73AF\u5883\u76EE\u5F55\u4E0D\u53EF\u7528\u3002" }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u804C\u8D23\u4E0E\u5B9A\u4F4D" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("textarea", { className: "cs-textarea", value: instructions, onChange: (event) => setInstructions(event.target.value), placeholder: "\u8FD9\u4E2A\u5C97\u4F4D\u662F\u8C01\u3001\u8D1F\u8D23\u4EC0\u4E48\u3001\u600E\u6837\u5224\u65AD\u505A\u5F97\u597D\u3002", "aria-label": "\u5C97\u4F4D\u804C\u8D23\u4E0E\u5B9A\u4F4D", style: { minHeight: 118 } }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldHint", children: "\u4F5C\u4E3A Agent \u6307\u4EE4\u6CE8\u5165\u8BE5\u5C97\u4F4D\u7684 DSH Agent Session\uFF1B\u5DE5\u5177\u548C\u6743\u9650\u7531\u6240\u9009 Agent preset \u51B3\u5B9A\u3002" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u7ED1\u5B9A Skill" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-choiceRow", children: skills.map((skill) => {
                const active = selectedSkills.includes(skill.id);
                return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "label",
                  {
                    className: `cs-choice${active ? " cs-choice--active" : ""}`,
                    style: { "--cs-tone": skill.color },
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { type: "checkbox", checked: active, onChange: () => toggleSkill(skill.id) }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-choiceLabel", children: skill.name }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-choiceDesc", children: [
                          skill.category,
                          " \xB7 stable v",
                          skill.stableVersion
                        ] })
                      ] })
                    ]
                  },
                  skill.id
                );
              }) })
            ] })
          ]
        }
      );
    }
    function SkillsPage({ snapshot, runAction, api }) {
      const skills = snapshot.skills;
      const mediaRecords = snapshot.media ?? [];
      const initial = skills[0] ?? null;
      const [selectedId, setSelectedId] = useState(initial?.id ?? null);
      const [text, setText] = useState(initial?.draft ?? "");
      const [debugOpen, setDebugOpen] = useState(false);
      const [metaSkill, setMetaSkill] = useState(void 0);
      const [mediaOpen, setMediaOpen] = useState(false);
      const [kindFilter, setKindFilter] = useState("all");
      const listed = skills.filter((skill) => kindFilter === "all" || (kindFilter === "media" ? Boolean(skill.media) : !skill.media));
      const counts = {
        all: skills.length,
        text: skills.filter((skill) => !skill.media).length,
        media: skills.filter((skill) => Boolean(skill.media)).length
      };
      const selected = listed.find((skill) => skill.id === selectedId) ?? listed[0] ?? null;
      useEffect(() => {
        if (selected && selected.id !== selectedId) {
          setSelectedId(selected.id);
          setText(selected.draft);
          setDebugOpen(false);
          setMediaOpen(false);
        }
      }, [selected?.id]);
      if (!skills.length) {
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            PageHeading,
            {
              title: "Skill",
              actions: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: () => setMetaSkill(null), children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 16 }),
                " \u65B0\u5EFA Skill"
              ] })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "skill", size: 22 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyTitle", children: "\u8FD8\u6CA1\u6709 Skill" })
          ] }),
          metaSkill !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            SkillMetaModal,
            {
              skill: metaSkill,
              onClose: () => setMetaSkill(void 0),
              runAction,
              onCreated: (skillId) => {
                setSelectedId(skillId);
                setKindFilter("all");
              }
            },
            metaSkill?.id ?? "new-skill"
          ) : null
        ] });
      }
      const filterBar = /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-assetToolbar", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          SegmentedControl,
          {
            label: "Skill \u7C7B\u578B",
            value: kindFilter,
            onChange: setKindFilter,
            options: [
              { value: "all", label: "\u5168\u90E8", count: counts.all },
              { value: "text", label: "\u6587\u672C", count: counts.text },
              { value: "media", label: "\u5A92\u4F53", count: counts.media }
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-assetCount", children: [
          listed.length,
          " \u4E2A Skill"
        ] })
      ] });
      if (!selected) {
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PageHeading, { title: "Skill" }),
          filterBar,
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "skill", size: 22 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyTitle", children: "\u6CA1\u6709\u5339\u914D\u7684 Skill" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: () => setKindFilter("all"), children: "\u6E05\u9664\u7B5B\u9009" })
          ] })
        ] });
      }
      const stable = stableContentOf2(selected);
      const draftChanged = isSkillDraftChanged2(selected);
      const unsaved = text.trim() !== selected.draft.trim();
      const diff = diffSummary(stable, text);
      const canPublish = !unsaved && selected.draft.trim() !== stable.trim();
      const deleteBlockedByRole = snapshot.roles.find((role) => role.skillIds.includes(selected.id));
      const deleteBlocked = Boolean(selected.media || deleteBlockedByRole);
      const deleteTitle = selected.media ? "\u521D\u59CB\u5A92\u4F53 Skill \u4E0D\u80FD\u5220\u9664" : deleteBlockedByRole ? `\u4ECD\u88AB\u5C97\u4F4D\u300C${deleteBlockedByRole.name}\u300D\u4F7F\u7528` : "\u5220\u9664\u8FD9\u4E2A Skill";
      const canCompare = selected.versions.length > 1 || draftChanged;
      const sampleDefault = snapshot.projects.find((project) => project.brief?.trim())?.brief?.slice(0, 180) ?? "\u8BF7\u7528\u4E09\u4E2A\u8981\u70B9\u8BF4\u660E\uFF1A\u4E3A\u4EC0\u4E48\u8981\u7ED9 Skill \u53D1\u7248\u672C\uFF1F";
      function selectSkill(skill) {
        setSelectedId(skill.id);
        setText(skill.draft);
        setDebugOpen(false);
        setMediaOpen(false);
      }
      async function saveDraft() {
        const response = await runAction("skill.saveDraft", { skillId: selected.id, content: text }, "\u8349\u7A3F\u5DF2\u4FDD\u5B58\uFF0Cstable \u4E0D\u53D7\u5F71\u54CD\u3002");
        if (response) setText(text.trim());
      }
      async function publish() {
        const response = await runAction("skill.publish", { skillId: selected.id, note: "\u4ECE\u5DE5\u4F5C\u53F0\u53D1\u5E03" }, "\u5DF2\u53D1\u5E03\u4E3A\u65B0\u7684 stable \u7248\u672C\u3002");
        if (response) setDebugOpen(false);
      }
      async function rollback() {
        const response = await runAction("skill.rollback", { skillId: selected.id }, "\u5DF2\u56DE\u6EDA\u5230\u4E0A\u4E00\u7A33\u5B9A\u7248\u672C\u3002");
        const updated = response?.snapshot.skills.find((skill) => skill.id === selected.id);
        if (updated) setText(updated.draft);
      }
      async function deleteSkill() {
        if (deleteBlocked) return;
        const response = await runAction("skill.delete", { skillId: selected.id }, "Skill \u5DF2\u5220\u9664\u3002");
        if (!response) return;
        const next = response.snapshot.skills.find((skill) => kindFilter === "media" === Boolean(skill.media) && skill.id !== selected.id) ?? response.snapshot.skills[0];
        if (next) {
          setSelectedId(next.id);
          setText(next.draft);
        }
        setDebugOpen(false);
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          PageHeading,
          {
            title: "Skill",
            actions: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: () => setMetaSkill(null), children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 16 }),
              " \u65B0\u5EFA Skill"
            ] })
          }
        ),
        filterBar,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-skillLayout", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("aside", { className: "cs-skillList", "aria-label": "Skill \u5217\u8868", children: listed.map((skill) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "button",
            {
              type: "button",
              className: `cs-skillItem${selected.id === skill.id ? " cs-skillItem--active" : ""}`,
              onClick: () => selectSkill(skill),
              "aria-pressed": selected.id === skill.id,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-skillIcon", style: { "--cs-tone": skill.color }, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: skill.icon, size: 16 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillInfo", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillName", children: [
                    skill.name,
                    isSkillDraftChanged2(skill) ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-skillDirty", title: "\u6709\u672A\u53D1\u5E03\u7684\u8349\u7A3F\u6539\u52A8" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-srOnly", children: "\u6709\u672A\u53D1\u5E03\u7684\u8349\u7A3F\u6539\u52A8" })
                    ] }) : null
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillMeta", children: [
                    skill.category,
                    " \xB7 stable v",
                    skill.stableVersion
                  ] })
                ] })
              ]
            },
            skill.id
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "cs-card", "aria-label": "Skill \u7F16\u8F91\u533A", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-editorHeader", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-editorTitle", children: selected.name }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-editorDesc", children: selected.description }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-editorMeta", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-chip cs-chip--sm", children: selected.category }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: "success", children: [
                    "stable v",
                    selected.stableVersion
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: draftChanged ? "warning" : "neutral", children: draftChanged ? "\u8349\u7A3F\u4E0E stable \u4E0D\u540C" : "\u8349\u7A3F\u4E0E stable \u4E00\u81F4" }),
                  selected.media ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: "info", children: [
                    "\u521D\u59CB\u5A92\u4F53 \xB7 ",
                    MEDIA_WORD[selected.media.capability]
                  ] }) : null,
                  unsaved ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warning", children: "\u6709\u672A\u4FDD\u5B58\u6539\u52A8" }) : null
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-editorActions", children: [
                selected.media ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--sm cs-btn--primary", onClick: () => setMediaOpen(true), children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "sparkle", size: 13 }),
                  " \u751F\u6210\u5A92\u4F53"
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "button",
                  {
                    type: "button",
                    className: "cs-btn cs-btn--sm",
                    onClick: () => setDebugOpen(true),
                    disabled: unsaved || !canCompare,
                    title: unsaved ? "\u5148\u4FDD\u5B58\u8349\u7A3F\uFF0C\u518D\u7528\u5DF2\u4FDD\u5B58\u7248\u672C\u505A A/B \u8C03\u8BD5" : !canCompare ? "\u5148\u4FDD\u5B58\u4E00\u4EFD\u4E0E stable \u4E0D\u540C\u7684\u8349\u7A3F\uFF0C\u6216\u53D1\u5E03\u7B2C\u4E8C\u4E2A\u7248\u672C" : "\u7528\u771F\u5B9E DSH Agent Session \u505A A/B \u8C03\u8BD5",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "play", size: 13 }),
                      " A/B \u8C03\u8BD5"
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "button",
                  {
                    type: "button",
                    className: "cs-btn cs-btn--sm",
                    onClick: rollback,
                    disabled: selected.stableHistory.length <= 1,
                    title: selected.stableHistory.length <= 1 ? "\u8FD8\u6CA1\u6709\u53EF\u56DE\u6EDA\u7684\u4E0A\u4E00\u7A33\u5B9A\u7248\u672C" : "\u56DE\u6EDA\u5230\u4E0A\u4E00\u7A33\u5B9A\u7248\u672C",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "refresh", size: 13 }),
                      " \u56DE\u6EDA\u4E0A\u4E00\u7248"
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "button",
                  {
                    type: "button",
                    className: "cs-btn cs-btn--sm",
                    onClick: saveDraft,
                    disabled: !unsaved,
                    title: unsaved ? "\u4FDD\u5B58\u8349\u7A3F\uFF0C\u4E0D\u5F71\u54CD stable" : "\u6CA1\u6709\u672A\u4FDD\u5B58\u7684\u8349\u7A3F\u6539\u52A8",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "edit", size: 13 }),
                      " \u4FDD\u5B58\u8349\u7A3F"
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "button",
                  {
                    type: "button",
                    className: `cs-btn cs-btn--sm${selected.media ? "" : " cs-btn--primary"}`,
                    onClick: publish,
                    disabled: !canPublish,
                    title: !canPublish ? unsaved ? "\u5148\u4FDD\u5B58\u8349\u7A3F\uFF0C\u518D\u53D1\u5E03 stable" : "\u8349\u7A3F\u4E0E stable \u4E00\u81F4\uFF0C\u65E0\u9700\u53D1\u5E03" : "\u53D1\u5E03\u4E3A\u65B0\u7684 stable \u7248\u672C",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "shield", size: 13 }),
                      " \u53D1\u5E03 stable"
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "cs-iconButton",
                    onClick: () => setMetaSkill(selected),
                    "aria-label": "\u7F16\u8F91 Skill \u540D\u79F0\u4E0E\u8BF4\u660E",
                    title: "\u7F16\u8F91\u540D\u79F0\u4E0E\u8BF4\u660E",
                    children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "edit", size: 14 })
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "cs-iconButton",
                    onClick: deleteSkill,
                    disabled: deleteBlocked,
                    "aria-label": "\u5220\u9664 Skill",
                    title: deleteTitle,
                    children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "trash", size: 14 })
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "textarea",
              {
                className: "cs-textarea cs-textarea--code",
                value: text,
                onChange: (event) => setText(event.target.value),
                "aria-label": "Skill \u8349\u7A3F\u5185\u5BB9",
                spellCheck: false,
                style: { marginTop: 16 }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-skillFooter", children: [
              selected.media ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-fieldHint", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                  MEDIA_WORD[selected.media.capability],
                  "\u6A21\u578B\u6863\u6848"
                ] }),
                " \u6587\u672C\u4F5C\u4E3A\u4F7F\u7528\u8BF4\u660E"
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldHint", children: "DSH \u8BFB\u53D6 stable \xB7 A/B \u8C03\u8BD5\u4F7F\u7528\u771F\u5B9E DSH Agent Session" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-diffStat", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-diffAdd", children: [
                  "+",
                  diff.added
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-diffRemove", children: [
                  "\u2212",
                  diff.removed
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u76F8\u5BF9 stable" }),
                unsaved ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\xB7 \u672A\u4FDD\u5B58" }) : null
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-versionList", children: [...selected.versions].reverse().map((version) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: `cs-versionItem${version.version === selected.stableVersion ? " cs-versionItem--current" : ""}`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-versionNum", children: [
                "v",
                version.version
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-versionBody", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-versionNote", children: version.note || "\u53D1\u5E03\u7248\u672C" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-versionTime", children: relativeTime(version.createdAt) })
              ] }),
              version.version === selected.stableVersion ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "success", children: "\u5F53\u524D stable" }) : null
            ] }, version.version)) })
          ] })
        ] }),
        debugOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          SkillCompareModal,
          {
            skill: selected,
            sampleDefault,
            onClose: () => setDebugOpen(false),
            runAction
          },
          selected.id
        ) : null,
        metaSkill !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          SkillMetaModal,
          {
            skill: metaSkill,
            onClose: () => setMetaSkill(void 0),
            runAction,
            onCreated: (skillId, content) => {
              setSelectedId(skillId);
              setKindFilter("all");
              if (content !== void 0) setText(content);
            }
          },
          metaSkill?.id ?? "new-skill"
        ) : null,
        mediaOpen && selected.media ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          MediaRunModal,
          {
            skill: selected,
            models: snapshot.models ?? [],
            media: mediaRecords,
            api,
            onClose: () => setMediaOpen(false),
            runAction
          },
          selected.id
        ) : null
      ] });
    }
    function mediaFileUrl(api, mediaId) {
      return api?.mediaUrl ? api.mediaUrl(mediaId) : `${STUDIO_API_PREFIX}/media/${encodeURIComponent(mediaId)}`;
    }
    function mediaShortBytes(value) {
      if (!value) return "";
      if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
      return `${Math.max(1, Math.ceil(value / 1024))} KB`;
    }
    function MediaArtifact({ record, api }) {
      const url = mediaFileUrl(api, record.id);
      const meta = [
        record.width && record.height ? `${record.width} \xD7 ${record.height}` : "",
        record.durationMs ? `${(record.durationMs / 1e3).toFixed(1)} \u79D2` : "",
        record.format ? record.format.toUpperCase() : "",
        mediaShortBytes(record.bytes)
      ].filter(Boolean).join(" \xB7 ");
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-mediaArtifact", children: [
        record.capability === "image" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("img", { className: "cs-mediaPreview", src: url, alt: record.prompt || "\u751F\u6210\u7684\u56FE\u50CF" }) : null,
        record.capability === "video" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("video", { className: "cs-mediaPreview", src: url, controls: true, playsInline: true, preload: "metadata", "aria-label": "\u751F\u6210\u7684\u89C6\u9891" }) : null,
        record.capability === "audio" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("audio", { className: "cs-mediaAudio", src: url, controls: true, preload: "metadata", "aria-label": "\u751F\u6210\u7684\u97F3\u9891" }) : null,
        record.capability === "3d" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-media3d", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-media3dIcon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "cube", size: 22 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-media3dName", children: [
              "3D \u6587\u4EF6\u5305 \xB7 ",
              record.format?.toUpperCase() ?? "ZIP"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-mediaMeta", children: "\u542B OBJ\u3001MTL \u4E0E\u8D34\u56FE\uFF0C\u89E3\u538B\u540E\u7528 3D \u8F6F\u4EF6\u6253\u5F00" })
          ] })
        ] }) : null,
        meta ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-mediaMeta", children: meta }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "a",
          {
            className: "cs-mediaDownload",
            href: url,
            download: record.fileName ?? true,
            target: record.capability === "3d" ? void 0 : "_blank",
            rel: "noreferrer",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "download", size: 13 }),
              " ",
              record.capability === "3d" ? "\u4E0B\u8F7D 3D \u538B\u7F29\u5305" : "\u4E0B\u8F7D\u539F\u6587\u4EF6"
            ]
          }
        )
      ] });
    }
    function MediaRunModal({ skill, models, media, api, onClose, runAction }) {
      const spec = skill.media;
      const capability = spec.capability;
      const word = MEDIA_WORD[capability];
      const promptLabel = capability === "audio" ? "\u53E3\u64AD\u6587\u672C" : "\u63D0\u793A\u8BCD";
      const records = media.filter((item) => item.skillId === skill.id);
      const [prompt, setPrompt] = useState(spec.defaultPrompt ?? "");
      const [imageUrl, setImageUrl] = useState("");
      const [currentId, setCurrentId] = useState(records[0]?.id ?? null);
      const [working, setWorking] = useState(false);
      const model = models.find((item) => item.capability === capability && Boolean(item.model?.trim()));
      const current = records.find((item) => item.id === currentId) ?? null;
      const canSubmit = Boolean(model) && !working && current?.status !== "pending" && (capability === "3d" ? imageUrl.trim().length > 0 : prompt.trim().length > 0);
      const generateLabel = capability === "3d" ? "\u751F\u6210 3D" : `\u751F\u6210${word}`;
      useEffect(() => {
        if (!current || current.status !== "pending") return;
        let stopped = false;
        let timer;
        const tick = async () => {
          if (stopped) return;
          await runAction("media.refresh", { mediaId: current.id });
          if (!stopped) timer = setTimeout(tick, 5e3);
        };
        timer = setTimeout(tick, 4e3);
        return () => {
          stopped = true;
          clearTimeout(timer);
        };
      }, [current?.id, current?.status]);
      async function generate() {
        if (!canSubmit) return;
        setWorking(true);
        const payload = { skillId: skill.id };
        if (capability === "3d") payload.imageUrl = imageUrl.trim();
        else payload.prompt = prompt.trim();
        const response = await runAction("media.generate", payload);
        setWorking(false);
        const mediaId = response?.result?.mediaId;
        if (typeof mediaId === "string") setCurrentId(mediaId);
      }
      async function refreshNow() {
        if (!current || working) return;
        setWorking(true);
        await runAction("media.refresh", { mediaId: current.id });
        setWorking(false);
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: skill.name,
          onClose,
          onSubmit: generate,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, children: "\u5173\u95ED" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "submit", className: "cs-btn cs-btn--primary", disabled: !canSubmit, children: working ? "\u5904\u7406\u4E2D\u2026" : current?.status === "pending" ? "\u751F\u6210\u4E2D\u2026" : generateLabel })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-mediaModelLine", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-skillIcon", style: { "--cs-tone": skill.color }, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: skill.icon, size: 16 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-mediaModelName", children: model ? `${model.name} \xB7 ${model.provider}` : `\u5C1A\u672A\u914D\u7F6E${word}\u6A21\u578B` }),
              spec.docsUrl ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("a", { className: "cs-mediaDocs", href: spec.docsUrl, target: "_blank", rel: "noreferrer", children: "\u5B98\u65B9\u6587\u6863" }) : null
            ] }),
            !model ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-formError", children: [
              "\u8BF7\u5148\u5728\u300C\u6A21\u578B\u4E0E\u6E20\u9053\u300D\u4E3A",
              word,
              "\u6A21\u578B\u6863\u6848\u586B\u5199\u6A21\u578B ID\u3001\u7AEF\u70B9\u548C\u51ED\u636E\u5F15\u7528\u3002"
            ] }) : null,
            capability === "3d" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u53C2\u8003\u56FE URL" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "input",
                {
                  className: "cs-input",
                  value: imageUrl,
                  onChange: (event) => setImageUrl(event.target.value),
                  "aria-label": "\u53C2\u8003\u56FE URL",
                  placeholder: "https://..."
                }
              )
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: promptLabel }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "textarea",
                {
                  className: "cs-textarea cs-mediaPrompt",
                  value: prompt,
                  onChange: (event) => setPrompt(event.target.value),
                  "aria-label": promptLabel,
                  spellCheck: false
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: MEDIA_SPEC_LINE[capability] }),
            current ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-mediaResult", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-mediaResultHead", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-mediaResultTitle", children: current.status === "succeeded" ? "\u751F\u6210\u5B8C\u6210" : current.status === "pending" ? "\u6B63\u5728\u751F\u6210\u2026" : "\u751F\u6210\u5931\u8D25" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-mediaResultModel", children: current.modelLabel })
              ] }),
              current.status === "pending" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-mediaPending", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-spinner", style: { width: 14, height: 14 } }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-mediaPendingText", children: [
                  "\u4EFB\u52A1\u5DF2\u63D0\u4EA4",
                  current.taskId ? `\uFF08${current.taskId}\uFF09` : "",
                  "\uFF0C\u9875\u9762\u4F1A\u81EA\u52A8\u5237\u65B0\u72B6\u6001\u3002"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: refreshNow, disabled: working, children: "\u5237\u65B0\u72B6\u6001" })
              ] }) : null,
              current.status === "failed" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-formError", children: current.error || "\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" }) : null,
              current.status === "succeeded" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MediaArtifact, { record: current, api }) : null
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-mediaEmpty", children: "\u8FD8\u6CA1\u6709\u751F\u6210\u8BB0\u5F55\u3002\u586B\u5199\u4E0A\u9762\u7684\u5185\u5BB9\uFF0C\u751F\u6210\u7ED3\u679C\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002" }),
            records.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-mediaHistory", "aria-label": "\u6700\u8FD1\u751F\u6210", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-mediaHistoryTitle", children: "\u6700\u8FD1\u751F\u6210" }),
              records.slice(0, 6).map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "button",
                {
                  type: "button",
                  className: `cs-mediaHistoryRow${item.id === currentId ? " cs-mediaHistoryRow--active" : ""}`,
                  onClick: () => setCurrentId(item.id),
                  "aria-pressed": item.id === currentId,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `cs-mediaStatus cs-mediaStatus--${item.status}`, children: item.status === "succeeded" ? "\u5DF2\u5B8C\u6210" : item.status === "pending" ? "\u751F\u6210\u4E2D" : "\u5931\u8D25" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-mediaHistoryPrompt", children: item.prompt }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-mediaHistoryTime", children: relativeTime(item.updatedAt) })
                  ]
                },
                item.id
              ))
            ] }) : null
          ]
        }
      );
    }
    function MediaGenerateModal({ skills, models, onClose, onPick }) {
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        Modal,
        {
          title: "\u751F\u6210\u7D20\u6750",
          onClose,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, children: "\u53D6\u6D88" }),
          children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-generatorList", children: skills.map((skill) => {
            const capability = skill.media.capability;
            const model = models.find((item) => item.capability === capability && Boolean(item.model?.trim()));
            return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              "button",
              {
                type: "button",
                className: "cs-generatorOption",
                onClick: () => onPick(skill.id),
                "aria-label": `\u751F\u6210${MEDIA_WORD[capability]}\u7D20\u6750 \xB7 ${skill.name}`,
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-generatorIcon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: skill.icon, size: 17 }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-generatorBody", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-generatorTitle", children: MEDIA_WORD[capability] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-generatorName", children: skill.name })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-generatorState", children: model ? model.name : "\u672A\u914D\u7F6E\u6A21\u578B" })
                ]
              },
              skill.id
            );
          }) })
        }
      );
    }
    function AssetBindModal({ record, snapshot, runAction, onClose }) {
      const projects = snapshot.projects.filter((project2) => project2.status !== "idea" && project2.channelIds.length);
      const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
      const project = projects.find((item) => item.id === projectId) ?? null;
      const [channelId, setChannelId] = useState(project?.channelIds[0] ?? "");
      const [busy, setBusy] = useState(false);
      useEffect(() => {
        if (project && !project.channelIds.includes(channelId)) setChannelId(project.channelIds[0] ?? "");
      }, [projectId]);
      const attached = Boolean(project?.attachments?.some((item) => item.mediaId === record.id && item.channelId === channelId));
      const needsReconfirm = project && (project.status === "approved" || project.status === "exported") && !attached;
      async function submit() {
        if (!project || !channelId || attached || busy) return;
        setBusy(true);
        const response = await runAction(
          "project.attachMedia",
          { projectId: project.id, channelId, mediaId: record.id },
          needsReconfirm ? "\u7D20\u6750\u5DF2\u6302\u8F7D\uFF0C\u8BF7\u91CD\u65B0\u786E\u8BA4\u540E\u5BFC\u51FA\u3002" : "\u7D20\u6750\u5DF2\u6302\u8F7D\u5230\u6E20\u9053\u3002"
        );
        setBusy(false);
        if (response) onClose();
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        Modal,
        {
          title: "\u7528\u4E8E\u9879\u76EE",
          onClose,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, disabled: busy, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: submit, disabled: !project || !channelId || attached || busy, children: busy ? "\u6302\u8F7D\u4E2D\u2026" : attached ? "\u5DF2\u5728\u6B64\u6E20\u9053" : "\u6302\u5230\u53D1\u5E03\u5305" })
          ] }),
          children: projects.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u9879\u76EE" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("select", { className: "cs-select", value: projectId, onChange: (event) => setProjectId(event.target.value), "aria-label": "\u6302\u8F7D\u9879\u76EE", children: projects.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: item.id, children: item.title }, item.id)) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u6E20\u9053" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("select", { className: "cs-select", value: channelId, onChange: (event) => setChannelId(event.target.value), "aria-label": "\u6302\u8F7D\u6E20\u9053", children: (project?.channelIds ?? []).map((id) => {
                const channel = channelFor2(snapshot.channels, id);
                return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: id, children: channel.name }, id);
              }) })
            ] }),
            needsReconfirm ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-formNote", children: "\u4FDD\u5B58\u540E\u9700\u91CD\u65B0\u786E\u8BA4\u5F53\u524D\u7248\u672C" }) : null
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyTitle", children: "\u8FD8\u6CA1\u6709\u53EF\u6302\u8F7D\u7684\u5185\u5BB9" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyText", children: "\u5148\u751F\u6210\u4E00\u7BC7\u5185\u5BB9\u3002" })
          ] })
        }
      );
    }
    function AssetsPage({ snapshot, runAction, api, onOpenProject }) {
      const allMedia = snapshot.media ?? [];
      const assets = allMedia.filter((item) => item.status === "succeeded" && Boolean(item.fileName));
      const skills = snapshot.skills.filter((skill) => Boolean(skill.media));
      const [capability, setCapability] = useState("all");
      const [usedOnly, setUsedOnly] = useState(false);
      const [chooserOpen, setChooserOpen] = useState(false);
      const [runSkillId, setRunSkillId] = useState(null);
      const [binding, setBinding] = useState(null);
      const usages = {};
      const projectList = snapshot.projects ?? [];
      for (const project of projectList) {
        for (const attachment of project.attachments ?? []) {
          (usages[attachment.mediaId] ??= []).push({ project, channel: channelFor2(snapshot.channels, attachment.channelId) });
        }
      }
      const counts = { all: assets.length, image: 0, video: 0, audio: 0, "3d": 0 };
      for (const asset of assets) counts[asset.capability] = (counts[asset.capability] ?? 0) + 1;
      const visible = assets.filter((asset) => (capability === "all" || asset.capability === capability) && (!usedOnly || Boolean(usages[asset.id]?.length))).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const runSkill = skills.find((skill) => skill.id === runSkillId) ?? null;
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page cs-assetsPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          PageHeading,
          {
            title: "\u7D20\u6750\u5E93",
            actions: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: () => setChooserOpen(true), children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "sparkle", size: 15 }),
              " \u751F\u6210\u7D20\u6750"
            ] })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-assetToolbar", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            SegmentedControl,
            {
              label: "\u6309\u7D20\u6750\u7C7B\u578B\u7B5B\u9009",
              value: capability,
              onChange: setCapability,
              options: [
                { value: "all", label: "\u5168\u90E8", count: counts.all },
                { value: "image", label: "\u56FE\u50CF", count: counts.image },
                { value: "video", label: "\u89C6\u9891", count: counts.video },
                { value: "audio", label: "\u97F3\u9891", count: counts.audio },
                { value: "3d", label: "3D", count: counts["3d"] }
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Switch, { checked: usedOnly, onChange: setUsedOnly, label: "\u53EA\u770B\u5DF2\u4F7F\u7528" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-assetCount", children: [
            visible.length,
            " \u4E2A\u7D20\u6750"
          ] })
        ] }),
        visible.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-assetGrid", "aria-label": "\u7D20\u6750\u5217\u8868", children: visible.map((asset) => {
          const url = mediaFileUrl(api, asset.id);
          const linked = usages[asset.id] ?? [];
          const meta = [
            asset.width && asset.height ? `${asset.width} \xD7 ${asset.height}` : "",
            asset.durationMs ? `${(asset.durationMs / 1e3).toFixed(1)} \u79D2` : "",
            asset.format ? asset.format.toUpperCase() : "",
            mediaShortBytes(asset.bytes)
          ].filter(Boolean).join(" \xB7 ");
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "cs-assetCard", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-assetStage", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-assetKind", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: asset.capability === "image" ? "image" : asset.capability === "video" ? "video" : asset.capability === "audio" ? "audio" : "cube", size: 13 }),
                " ",
                MEDIA_WORD[asset.capability]
              ] }),
              asset.capability === "image" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("img", { className: "cs-assetImage", src: url, alt: asset.prompt || "\u751F\u6210\u7D20\u6750", loading: "lazy" }) : null,
              asset.capability === "video" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("video", { className: "cs-assetVideo", src: url, controls: true, preload: "metadata", "aria-label": "\u7D20\u6750\u89C6\u9891" }) : null,
              asset.capability === "audio" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-assetAudioWrap", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-assetAudioMark", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "audio", size: 28 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("audio", { className: "cs-assetAudio", src: url, controls: true, preload: "metadata", "aria-label": "\u7D20\u6750\u97F3\u9891" })
              ] }) : null,
              asset.capability === "3d" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-asset3d", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "cube", size: 40 }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "3D \u6A21\u578B \xB7 OBJ / ZIP" })
              ] }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-assetBody", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-assetMeta", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: asset.modelLabel }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: relativeTime(asset.createdAt) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-assetPrompt", title: asset.prompt, children: asset.prompt }),
              meta ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-assetMeta", children: meta }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-assetUsage", children: linked.length ? linked.map(({ project, channel }) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "button",
                {
                  type: "button",
                  className: "cs-assetUse",
                  onClick: () => onOpenProject(project.id),
                  "aria-label": `\u6253\u5F00\u300A${project.title}\u300B \xB7 ${channel.name}`,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-assetUseDot", style: { "--cs-tone": channel.color } }),
                    channel.name,
                    " \xB7 ",
                    project.title
                  ]
                },
                `${project.id}-${channel.id}`
              )) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-assetUnused", children: "\u672A\u6302\u8F7D\u5230\u9879\u76EE" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-assetActions", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: () => setBinding(asset), children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 13 }),
                  " \u7528\u4E8E\u9879\u76EE"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("a", { className: "cs-btn cs-btn--sm", href: url, download: asset.fileName ?? true, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "download", size: 13 }),
                  " \u4E0B\u8F7D"
                ] })
              ] })
            ] })
          ] }, asset.id);
        }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-empty", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "image", size: 22 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyTitle", children: assets.length ? "\u6CA1\u6709\u5339\u914D\u7684\u7D20\u6750" : "\u8FD8\u6CA1\u6709\u7D20\u6750" }),
          assets.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: () => {
            setCapability("all");
            setUsedOnly(false);
          }, children: "\u6E05\u9664\u7B5B\u9009" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", onClick: () => setChooserOpen(true), children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "sparkle", size: 15 }),
            " \u751F\u6210\u7B2C\u4E00\u4EFD\u7D20\u6750"
          ] })
        ] }),
        chooserOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          MediaGenerateModal,
          {
            skills,
            models: snapshot.models ?? [],
            onClose: () => setChooserOpen(false),
            onPick: (skillId) => {
              setChooserOpen(false);
              setRunSkillId(skillId);
            }
          }
        ) : null,
        runSkill ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          MediaRunModal,
          {
            skill: runSkill,
            models: snapshot.models ?? [],
            media: allMedia,
            api,
            onClose: () => setRunSkillId(null),
            runAction
          },
          runSkill.id
        ) : null,
        binding ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          AssetBindModal,
          {
            record: binding,
            snapshot,
            runAction,
            onClose: () => setBinding(null)
          },
          binding.id
        ) : null
      ] });
    }
    function SkillMetaModal({ skill, onClose, runAction, onCreated }) {
      const [name, setName] = useState(skill?.name ?? "");
      const [category, setCategory] = useState(skill?.category ?? "\u81EA\u5B9A\u4E49");
      const [description, setDescription] = useState(skill?.description ?? "");
      const [content, setContent] = useState("");
      const [working, setWorking] = useState(false);
      const editing = Boolean(skill);
      async function submit() {
        if (working || !name.trim() || !editing && !content.trim()) return;
        setWorking(true);
        const payload = { name, category, description };
        if (editing) payload.skillId = skill.id;
        else payload.content = content;
        const response = await runAction(editing ? "skill.update" : "skill.create", payload, editing ? "Skill \u540D\u79F0\u4E0E\u8BF4\u660E\u5DF2\u66F4\u65B0\u3002" : "Skill \u5DF2\u521B\u5EFA\u3002");
        if (response) {
          if (!editing) onCreated?.(response.result.skillId, content);
          onClose();
        } else {
          setWorking(false);
        }
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: editing ? `\u7F16\u8F91 Skill \xB7 ${skill.name}` : "\u65B0\u5EFA Skill",
          onClose,
          onSubmit: submit,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "submit", className: "cs-btn cs-btn--primary", disabled: working || !name.trim() || !editing && !content.trim(), children: [
              working ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-spinner", style: { width: 14, height: 14 } }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "check", size: 15 }),
              working ? "\u6B63\u5728\u4FDD\u5B58\u2026" : editing ? "\u4FDD\u5B58\u4FEE\u6539" : "\u521B\u5EFA Skill"
            ] })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-formGrid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u540D\u79F0" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: name, onChange: (event) => setName(event.target.value), "aria-label": "Skill \u540D\u79F0", placeholder: "\u4F8B\u5982\uFF1A\u89C2\u70B9\u63D0\u70BC" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u5206\u7C7B" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: category, onChange: (event) => setCategory(event.target.value), "aria-label": "Skill \u5206\u7C7B", placeholder: "\u4F8B\u5982\uFF1A\u7F16\u8F91\u65B9\u6CD5" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u8BF4\u660E" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: description, onChange: (event) => setDescription(event.target.value), "aria-label": "Skill \u8BF4\u660E", placeholder: "\u4E00\u53E5\u8BDD\u8BF4\u660E\u4EC0\u4E48\u65F6\u5019\u4F7F\u7528\u5B83" })
            ] }),
            !editing ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u521D\u59CB\u5185\u5BB9" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("textarea", { className: "cs-textarea cs-textarea--code", value: content, onChange: (event) => setContent(event.target.value), "aria-label": "Skill \u521D\u59CB\u5185\u5BB9", placeholder: "\u5199\u4E0B\u7ED9 Agent \u7684\u5DE5\u4F5C\u65B9\u6CD5\u3001\u6B65\u9AA4\u6216\u5224\u65AD\u6807\u51C6\u3002", spellCheck: false, style: { minHeight: 180 } })
            ] }) : null
          ]
        }
      );
    }
    function SkillCompareModal({ skill, sampleDefault, onClose, runAction }) {
      const versions = [...skill.versions].sort((a, b) => b.version - a.version);
      const draftDiffers = skill.draft.trim() !== stableContentOf2(skill).trim();
      const fallbackB = draftDiffers ? "draft" : versions.find((version) => version.version !== skill.stableVersion)?.version ?? "draft";
      const [testInput, setTestInput] = useState(sampleDefault || "");
      const [versionA, setVersionA] = useState(String(skill.stableVersion));
      const [versionB, setVersionB] = useState(String(fallbackB));
      const [judge, setJudge] = useState(true);
      const [criteria, setCriteria] = useState("");
      const [result, setResult] = useState(null);
      const [working, setWorking] = useState(false);
      const sameCandidate = versionA === versionB;
      const optionLabel = (version) => `v${version.version}${version.version === skill.stableVersion ? " \xB7 stable" : ""}`;
      async function runCompare() {
        if (working || !testInput.trim() || sameCandidate) return;
        setWorking(true);
        const payload = {
          skillId: skill.id,
          input: testInput,
          a: versionA === "draft" ? "draft" : Number(versionA),
          b: versionB === "draft" ? "draft" : Number(versionB),
          judge
        };
        if (judge && criteria.trim()) payload.criteria = criteria.trim();
        const response = await runAction("skill.compare", payload);
        if (response) setResult(response.result);
        setWorking(false);
      }
      function tokenText(usage) {
        if (!usage) return "";
        const total = usage.totalTokens ?? Number(usage.inputTokens ?? 0) + Number(usage.outputTokens ?? 0);
        return total ? `${total} tokens` : "";
      }
      function CandidateCard({ side, candidate }) {
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "cs-compareCard", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("header", { className: "cs-compareHead", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: side === "A" ? "info" : "warning", children: side }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { className: "cs-compareLabel", children: candidate.label }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-compareMeta", children: tokenText(candidate.usage) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-compareOutput", "aria-label": `${side} \u8F93\u51FA`, children: candidate.output }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-compareFoot", title: candidate.sessionId, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "flow", size: 12 }),
            " DSH Session \xB7 ",
            String(candidate.sessionId ?? "").replace(/^creator-studio-/, "").slice(0, 8)
          ] })
        ] });
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: `A/B \u8C03\u8BD5 \xB7 ${skill.name}`,
          subtitle: "\u771F\u5B9E DSH Agent Session",
          onClose,
          onSubmit: runCompare,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, disabled: working, children: "\u5173\u95ED" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "submit", className: "cs-btn cs-btn--primary", disabled: working || !testInput.trim() || sameCandidate, children: [
              working ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-spinner", style: { width: 14, height: 14 } }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "play", size: 14 }),
              working ? judge ? "\u6B63\u5728\u8FD0\u884C A/B \u4E0E\u8BC4\u5BA1\u2026" : "\u6B63\u5728\u8FD0\u884C A/B\u2026" : result ? "\u91CD\u65B0\u5BF9\u6BD4" : "\u5F00\u59CB\u5BF9\u6BD4"
            ] })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-formGrid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "A \u7248\u672C" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("select", { className: "cs-select", value: versionA, "aria-label": "A \u7248\u672C", onChange: (event) => {
                  setVersionA(event.target.value);
                  setResult(null);
                }, children: [
                  versions.map((version) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: String(version.version), children: optionLabel(version) }, version.version)),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "draft", children: "\u8349\u7A3F\uFF08\u5DF2\u4FDD\u5B58\uFF09" })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "B \u7248\u672C" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("select", { className: "cs-select", value: versionB, "aria-label": "B \u7248\u672C", onChange: (event) => {
                  setVersionB(event.target.value);
                  setResult(null);
                }, children: [
                  versions.map((version) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: String(version.version), children: optionLabel(version) }, version.version)),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "draft", children: "\u8349\u7A3F\uFF08\u5DF2\u4FDD\u5B58\uFF09" })
                ] })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u6D4B\u8BD5\u4EFB\u52A1" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "textarea",
                {
                  className: "cs-textarea",
                  value: testInput,
                  onChange: (event) => setTestInput(event.target.value),
                  "aria-label": "A/B \u6D4B\u8BD5\u4EFB\u52A1",
                  placeholder: "\u63CF\u8FF0\u4E00\u4E2A\u5177\u4F53\u4EFB\u52A1\uFF0C\u8BA9\u4E24\u7248 Skill \u5404\u81EA\u5B8C\u6210\u3002",
                  style: { minHeight: 96 }
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-compareControls", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Switch, { checked: judge, onChange: (next) => {
                setJudge(next);
                setResult(null);
              }, label: "DSH \u8BC4\u5BA1" }),
              judge ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "input",
                {
                  className: "cs-input cs-compareCriteria",
                  value: criteria,
                  onChange: (event) => setCriteria(event.target.value),
                  "aria-label": "\u8BC4\u5BA1\u6807\u51C6",
                  placeholder: "\u8BC4\u5BA1\u6807\u51C6\uFF08\u53EF\u9009\uFF09\uFF1A\u76EE\u6807\u8FBE\u6210\u3001\u6E05\u6670\u5EA6\u3001\u53EF\u6267\u884C\u6027\u2026"
                }
              ) : null
            ] }),
            sameCandidate ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-compareHint", children: "A \u4E0E B \u9009\u62E9\u4E86\u540C\u4E00\u4E2A\u7248\u672C\uFF0C\u8BF7\u66F4\u6362\u5176\u4E2D\u4E00\u4E2A\u3002" }) : null,
            result ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-compareGrid", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CandidateCard, { side: "A", candidate: result.candidates.a }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CandidateCard, { side: "B", candidate: result.candidates.b })
              ] }),
              result.judge ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "cs-judgePanel", "aria-label": "DSH \u8BC4\u5BA1\u7ED3\u679C", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-judgeHead", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-judgeTitle", children: "\u8BC4\u5BA1\u7ED3\u8BBA" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: result.judge.winner === "tie" ? "neutral" : "success", children: result.judge.winner === "tie" ? "\u6301\u5E73" : `${result.judge.winner} \u66F4\u4F18` }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-judgeScore", children: [
                    "A ",
                    result.judge.scores.A,
                    " \xB7 B ",
                    result.judge.scores.B
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-compareMeta", children: tokenText(result.judge.usage) })
                ] }),
                result.judge.summary ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "cs-judgeSummary", children: result.judge.summary }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-judgeReasons", children: [
                  result.judge.reasonsA?.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "A" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { children: result.judge.reasonsA.map((reason, index) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("li", { children: reason }, index)) })
                  ] }) : null,
                  result.judge.reasonsB?.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "B" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { children: result.judge.reasonsB.map((reason, index) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("li", { children: reason }, index)) })
                  ] }) : null
                ] })
              ] }) : null
            ] }) : null
          ]
        }
      );
    }
    function TextModelModal({ current, onClose, runAction }) {
      const [catalog, setCatalog] = useState(null);
      const [loading, setLoading] = useState(true);
      const [provider, setProvider] = useState("");
      const [model, setModel] = useState("");
      const [saving, setSaving] = useState(false);
      useEffect(() => {
        let alive = true;
        (async () => {
          const response = runAction ? await runAction("model.catalog") : null;
          if (!alive) return;
          const data = response?.result && response.result.available ? response.result : { available: false, providers: [], default: null, failures: [] };
          setCatalog(data);
          const groups2 = data.providers ?? [];
          const preferred = groups2.find((group) => group.id === current?.provider) ?? groups2.find((group) => group.id === data.default?.provider) ?? groups2[0];
          const firstModel = preferred?.models?.find((item) => item.id === current?.model) ?? preferred?.models?.find((item) => item.id === data.default?.model) ?? preferred?.models?.[0];
          setProvider(preferred?.id ?? "");
          setModel(firstModel?.id ?? "");
          setLoading(false);
        })();
        return () => {
          alive = false;
        };
      }, []);
      const groups = catalog?.providers ?? [];
      const activeGroup = groups.find((group) => group.id === provider) ?? groups[0];
      const models = activeGroup?.models ?? [];
      async function submit() {
        if (!runAction || !provider || !model || saving) return;
        setSaving(true);
        const modelName = models.find((item) => item.id === model)?.name ?? model;
        const response = await runAction("model.text.save", { provider, model, label: modelName }, "DSH \u6A21\u578B\u5DF2\u542F\u7528\u3002");
        if (response) {
          onClose();
        } else {
          setSaving(false);
        }
      }
      const noCatalog = !loading && (!catalog?.available || !groups.length);
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        Modal,
        {
          title: "DSH \u6587\u672C\u6A21\u578B",
          onClose,
          onSubmit: submit,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "submit", className: "cs-btn cs-btn--primary", disabled: loading || saving || noCatalog || !provider || !model, children: saving ? "\u542F\u7528\u4E2D\u2026" : "\u4FDD\u5B58\u5E76\u542F\u7528" })
          ] }),
          children: loading ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-inlineLoading", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-spinner" }),
            " \u8BFB\u53D6\u6A21\u578B\u76EE\u5F55\u2026"
          ] }) : noCatalog ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-empty cs-empty--inline", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyTitle", children: catalog?.available ? "\u8FD8\u6CA1\u6709\u53EF\u7528\u6A21\u578B" : "DSH \u6A21\u578B\u670D\u52A1\u4E0D\u53EF\u7528" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-emptyText", children: catalog?.available ? "\u8BF7\u5148\u5728 DSH \u7684\u300C\u8BBE\u7F6E \u2192 \u6A21\u578B\u300D\u4E2D\u542F\u7528\u4E00\u4E2A\u6A21\u578B\u3002" : "\u5F53\u524D\u65E0\u6CD5\u8BBF\u95EE DSH \u6A21\u578B\u76EE\u5F55\uFF0C\u8BF7\u68C0\u67E5\u5BBF\u4E3B\u6A21\u578B\u8BBE\u7F6E\u3002" }),
            catalog?.failures?.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-smallNote", children: [
              catalog.failures[0].name,
              "\uFF1A",
              catalog.failures[0].message
            ] }) : null
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u6A21\u578B\u670D\u52A1" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "select",
                {
                  className: "cs-select",
                  value: provider,
                  "aria-label": "\u6A21\u578B\u670D\u52A1",
                  onChange: (event) => {
                    const next = event.target.value;
                    const group = groups.find((item) => item.id === next);
                    setProvider(next);
                    setModel(group?.models?.[0]?.id ?? "");
                  },
                  children: groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: group.id, children: group.name }, group.id))
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u6A21\u578B" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("select", { className: "cs-select", value: model, "aria-label": "\u6587\u672C\u6A21\u578B", onChange: (event) => setModel(event.target.value), children: models.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: item.id, children: item.name }, item.id)) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: "\u51ED\u636E\u7531 DSH \u63D0\u4F9B\uFF0C\u96D5\u9F99\u9601\u4E0D\u4FDD\u5B58\u5BC6\u94A5\u3002" })
          ] })
        }
      );
    }
    function MediaModelModal({ model, onClose, runAction }) {
      const [name, setName] = useState(model?.name ?? "");
      const [provider, setProvider] = useState(model?.provider ?? "");
      const [modelId, setModelId] = useState(model?.model ?? "");
      const [endpoint, setEndpoint] = useState(model?.endpoint ?? "");
      const [credentialRef, setCredentialRef] = useState(model?.credentialRef ?? "");
      const [capability, setCapability] = useState(model?.capability ?? "image");
      const [saving, setSaving] = useState(false);
      async function submit() {
        if (!runAction || !name.trim() || !provider.trim() || saving) return;
        setSaving(true);
        const response = await runAction("model.save", {
          ...model?.id ? { id: model.id } : {},
          name,
          provider,
          model: modelId,
          endpoint,
          credentialRef,
          capability
        }, "\u6A21\u578B\u6863\u6848\u5DF2\u4FDD\u5B58\u3002");
        if (response) onClose();
        else setSaving(false);
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: model ? "\u7F16\u8F91\u6A21\u578B\u6863\u6848" : "\u65B0\u5EFA\u6A21\u578B\u6863\u6848",
          onClose,
          onSubmit: submit,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "submit", className: "cs-btn cs-btn--primary", disabled: !name.trim() || !provider.trim() || saving, children: saving ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58" })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-formGrid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u540D\u79F0" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: name, "aria-label": "\u6A21\u578B\u540D\u79F0", onChange: (event) => setName(event.target.value), placeholder: "\u4F8B\u5982\uFF1A\u5C01\u9762\u56FE\u6A21\u578B" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u7C7B\u578B" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("select", { className: "cs-select", value: capability, "aria-label": "\u6A21\u578B\u7C7B\u578B", onChange: (event) => setCapability(event.target.value), children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "image", children: "\u56FE\u7247" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "video", children: "\u89C6\u9891" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "audio", children: "\u8BED\u97F3" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "3d", children: "3D" })
                ] })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-formGrid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u670D\u52A1" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: provider, "aria-label": "\u6A21\u578B\u670D\u52A1", onChange: (event) => setProvider(event.target.value), placeholder: "\u4F8B\u5982\uFF1AOpenAI \u517C\u5BB9" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u6A21\u578B ID" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: modelId, "aria-label": "\u6A21\u578B\u6807\u8BC6", onChange: (event) => setModelId(event.target.value), placeholder: "gpt-image-1" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u7AEF\u70B9\uFF08\u53EF\u9009\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: endpoint, "aria-label": "\u6A21\u578B\u7AEF\u70B9", onChange: (event) => setEndpoint(event.target.value), placeholder: "https://api.example.com/v1" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u51ED\u636E\u5F15\u7528\uFF08DSH \u51ED\u636E\u540D\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: credentialRef, "aria-label": "\u51ED\u636E\u5F15\u7528", onChange: (event) => setCredentialRef(event.target.value), placeholder: "ARK_API_KEY" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: "\u53EA\u4FDD\u5B58 DSH \u51ED\u636E\u540D\uFF0C\u4E0D\u4FDD\u5B58\u5BC6\u94A5\u3002" })
          ]
        }
      );
    }
    function ChannelEditorModal({ channel, onClose, runAction }) {
      const [name, setName] = useState(channel?.name ?? "");
      const [platform, setPlatform] = useState(channel?.platform ?? "");
      const [format, setFormat] = useState(channel?.format ?? "");
      const [context, setContext] = useState(channel?.context ?? "");
      const [working, setWorking] = useState(false);
      const editing = Boolean(channel);
      async function submit() {
        if (working || !name.trim() || !platform.trim() || !format.trim() || !context.trim()) return;
        setWorking(true);
        const payload = { name, platform, format, context };
        if (editing) payload.id = channel.id;
        const response = await runAction("channel.save", payload, editing ? "\u6E20\u9053\u89C4\u5219\u4E0A\u4E0B\u6587\u5DF2\u66F4\u65B0\u3002" : "\u6E20\u9053\u5DF2\u521B\u5EFA\u3002");
        if (response) onClose();
        else setWorking(false);
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: editing ? `\u7F16\u8F91\u6E20\u9053 \xB7 ${channel.name}` : "\u65B0\u5EFA\u6E20\u9053",
          onClose,
          onSubmit: submit,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn", onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "submit", className: "cs-btn cs-btn--primary", disabled: working || !name.trim() || !platform.trim() || !format.trim() || !context.trim(), children: [
              working ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-spinner", style: { width: 14, height: 14 } }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "check", size: 15 }),
              working ? "\u6B63\u5728\u4FDD\u5B58\u2026" : editing ? "\u4FDD\u5B58\u6E20\u9053" : "\u521B\u5EFA\u6E20\u9053"
            ] })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-formGrid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u6E20\u9053\u540D\u79F0" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: name, onChange: (event) => setName(event.target.value), "aria-label": "\u6E20\u9053\u540D\u79F0", placeholder: "\u4F8B\u5982\uFF1A\u5C0F\u7EA2\u4E66\u56FE\u6587" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u5E73\u53F0" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: platform, onChange: (event) => setPlatform(event.target.value), "aria-label": "\u6E20\u9053\u5E73\u53F0", placeholder: "\u4F8B\u5982\uFF1A\u5C0F\u7EA2\u4E66" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u4EA7\u7269\u5F62\u6001" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { className: "cs-input", value: format, onChange: (event) => setFormat(event.target.value), "aria-label": "\u4EA7\u7269\u5F62\u6001", placeholder: "\u4F8B\u5982\uFF1A\u56FE\u6587\u7B14\u8BB0\u3001\u77ED\u5E16\u4E32\u3001\u89C6\u9891\u811A\u672C" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "cs-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u89C4\u5219\u4E0A\u4E0B\u6587" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "textarea",
                {
                  className: "cs-textarea cs-channelContextInput",
                  value: context,
                  onChange: (event) => setContext(event.target.value),
                  "aria-label": "\u6E20\u9053\u89C4\u5219\u4E0A\u4E0B\u6587",
                  placeholder: "\u7528\u81EA\u7136\u8BED\u8A00\u63CF\u8FF0\u8FD9\u4E2A\u6E20\u9053\u7684\u8BFB\u8005\u3001\u8868\u8FBE\u4E60\u60EF\u3001\u7ED3\u6784\u4E0E\u6CE8\u610F\u4E8B\u9879\u3002\u8FD9\u6BB5\u6587\u5B57\u4F1A\u8FDB\u5165\u6539\u5199\u5C97\u4F4D\u7684 Agent \u4E0A\u4E0B\u6587\u3002",
                  style: { minHeight: 190 }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldHint", children: "\u7EAF\u81EA\u7136\u8BED\u8A00\u8FDB\u5165 Agent \u4E0A\u4E0B\u6587\uFF0C\u4E0D\u505A\u6570\u5B57\u6821\u9A8C\u3002" })
            ] })
          ]
        }
      );
    }
    function CapabilitiesPage({ snapshot, runAction }) {
      const models = snapshot.models ?? [];
      const channels = snapshot.channels ?? [];
      const settings = snapshot.settings ?? { textModel: null };
      const mediaModels = models.filter((model) => model.capability !== "text");
      const environments = executionEnvironments(snapshot);
      const [textOpen, setTextOpen] = useState(false);
      const [editingModel, setEditingModel] = useState(void 0);
      const [editingChannel, setEditingChannel] = useState(void 0);
      const modelIcon = (capability) => capability === "image" ? "image" : capability === "video" ? "video" : capability === "audio" ? "audio" : capability === "3d" ? "cube" : "sparkle";
      const statusMeta = (status) => status === "ready" ? { label: "\u672C\u5730\u53EF\u7528", tone: "neutral" } : status === "preview" ? { label: "\u5DF2\u914D\u7F6E", tone: "warning" } : { label: "\u672A\u914D\u7F6E", tone: "neutral" };
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page cs-modelsPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PageHeading, { title: "\u6A21\u578B\u4E0E\u6E20\u9053" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { "aria-label": "\u5DE5\u4F5C\u6D41\u6267\u884C\u73AF\u5883", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-sectionLabel", children: "\u5DE5\u4F5C\u6D41\u6267\u884C\u73AF\u5883" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-engineGrid cs-engineGrid--single", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "cs-executionCard", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-executionHead", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-engineMark", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "capability", size: 17 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-executionIdentity", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-executionName", children: "DSH" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-executionMeta", children: "\u5DE5\u4F5C\u6D41\u59CB\u7EC8\u5728\u5F53\u524D DSH \u4E2D\u8FD0\u884C\uFF1BDSH \u6309\u5C97\u4F4D\u7684\u6267\u884C\u73AF\u5883\u4E0E Agent \u914D\u7F6E\u9A71\u52A8\u6267\u884C\u3002" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "neutral", children: "\u5F53\u524D\u6267\u884C\u5BBF\u4E3B" })
            ] }),
            environments.map((environment) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-executionTarget", "aria-label": `${environment.name} \u76EE\u6807\u6267\u884C\u73AF\u5883`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-executionTargetHead", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-fieldLabel", children: "\u5C97\u4F4D\u53EF\u7ED1\u5B9A\u7684\u76EE\u6807\u73AF\u5883" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-executionTargetName", children: environment.name }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: environment.available ? "neutral" : "warning", children: environment.available ? "\u5DF2\u8FDE\u63A5" : "\u672A\u8FDE\u63A5" })
              ] }),
              environment.available ? environment.agents.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-executionAgents", children: environment.agents.map((agent) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "sparkle", size: 12 }),
                agent.name,
                agent.isDefault ? " \xB7 \u9ED8\u8BA4" : "",
                agent.broken ? " \xB7 \u4E0D\u53EF\u7528" : ""
              ] }, agent.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: environment.message ?? "\u5F53\u524D\u73AF\u5883\u6CA1\u6709\u53EF\u7528\u7684 Agent Preset\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: environment.message ?? "\u672A\u8FDE\u63A5\u8BE5\u6267\u884C\u73AF\u5883\u3002" })
            ] }, environment.id)),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: "Agent \u5217\u8868\u6765\u81EA DSH Agent Presets\u3002\u672C\u5730 / \u8FDC\u7AEF Claude Code\u3001Codex \u7B49\u6267\u884C\u73AF\u5883\u5C06\u5728\u540E\u7EED\u901A\u8FC7\u9002\u914D\u5668\u63A5\u5165\u3002" })
          ] }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { "aria-label": "DSH \u6587\u672C\u6A21\u578B", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-sectionLabel", children: "\u6587\u672C\u6A21\u578B" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-engineGrid cs-engineGrid--single", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "cs-engineCard cs-engineCard--active", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-engineHead", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-engineMark", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "capability", size: 17 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-engineName", children: "DSH \u6A21\u578B" }),
              settings.textModel ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-engineCurrent", children: "\u5F53\u524D" }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-engineMeta", children: settings.textModel ? `${settings.textModel.label} \xB7 ${settings.textModel.provider}` : "\u5C1A\u672A\u9009\u62E9\u6A21\u578B" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-engineActions", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: () => setTextOpen(true), disabled: !runAction, children: settings.textModel ? "\u66F4\u6362\u6A21\u578B" : "\u9009\u62E9\u6A21\u578B" }) })
          ] }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "cs-capSection", "aria-label": "\u5A92\u4F53\u6A21\u578B\u6863\u6848", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-listHead", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u6A21\u578B\u6863\u6848" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "cs-linkBtn", onClick: () => setEditingModel(null), disabled: !runAction, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 14 }),
              " \u65B0\u5EFA\u6A21\u578B"
            ] })
          ] }),
          mediaModels.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-mediaGrid", children: mediaModels.map((model) => {
            const meta = statusMeta(model.status);
            return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "cs-mediaCard", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-mediaTop", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-mediaIcon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: modelIcon(model.capability), size: 17 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-mediaType", children: MODEL_CAPABILITY_LABEL[model.capability] ?? model.capability }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: meta.tone, children: meta.label })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-mediaName", children: model.name }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "cs-mediaFacts", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u670D\u52A1" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: model.provider })
                ] }),
                model.model ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6A21\u578B" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: model.model })
                ] }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-mediaFoot", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                  "r",
                  model.revision ?? 1
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "cs-btn cs-btn--sm", onClick: () => setEditingModel(model), disabled: !runAction, children: "\u7F16\u8F91" })
              ] })
            ] }, model.id);
          }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-overEmpty", children: "\u8FD8\u6CA1\u6709\u5A92\u4F53\u6A21\u578B\u6863\u6848\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "cs-capSection", "aria-label": "\u6E20\u9053\u89C4\u5219", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-listHead", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u6E20\u9053\u89C4\u5219" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-channelHeadActions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-countMeta", children: [
                channels.length,
                " \u4E2A\u6E20\u9053"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "button",
                {
                  type: "button",
                  className: "cs-iconButton",
                  onClick: () => setEditingChannel(null),
                  disabled: !runAction,
                  "aria-label": "\u65B0\u5EFA\u6E20\u9053",
                  title: "\u65B0\u5EFA\u6E20\u9053",
                  children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 15 })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-channelGrid", children: channels.map((channel) => {
            const used = snapshot.projects.filter((project) => project.channelIds.includes(channel.id)).length;
            const canDelete = used === 0 && Boolean(runAction);
            return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "cs-channelCard", style: { "--cs-tone": channel.color }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-channelTop cs-channelTop--compact", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-channelRuleDot" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", { className: "cs-channelName", children: channel.name }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-channelFormat", children: [
                  channel.platform,
                  " \xB7 ",
                  channel.format
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-channelActions", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "button",
                    {
                      type: "button",
                      className: "cs-iconButton",
                      onClick: () => setEditingChannel(channel),
                      disabled: !runAction,
                      "aria-label": `\u7F16\u8F91\u6E20\u9053 ${channel.name}`,
                      title: "\u7F16\u8F91\u6E20\u9053",
                      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "edit", size: 14 })
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "button",
                    {
                      type: "button",
                      className: "cs-iconButton",
                      onClick: async () => {
                        await runAction("channel.delete", { channelId: channel.id }, "\u6E20\u9053\u5DF2\u5220\u9664\u3002");
                      },
                      disabled: !canDelete,
                      "aria-label": `\u5220\u9664\u6E20\u9053 ${channel.name}`,
                      title: used ? `\u4ECD\u88AB ${used} \u4E2A\u5185\u5BB9\u9879\u76EE\u4F7F\u7528` : "\u5220\u9664\u6E20\u9053",
                      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "trash", size: 14 })
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "cs-channelContext", children: channel.context }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-channelFoot", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                  "r",
                  channel.revision,
                  channel.updatedAt ? ` \xB7 ${relativeTime(channel.updatedAt)}` : ""
                ] }),
                used ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-chip cs-chip--sm", children: [
                  used,
                  " \u4E2A\u5185\u5BB9\u4F7F\u7528"
                ] }) : null
              ] })
            ] }, channel.id);
          }) })
        ] }),
        textOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(TextModelModal, { current: settings.textModel, onClose: () => setTextOpen(false), runAction }) : null,
        editingModel !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MediaModelModal, { model: editingModel, onClose: () => setEditingModel(void 0), runAction }, editingModel?.id ?? "new-model") : null,
        editingChannel !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(ChannelEditorModal, { channel: editingChannel, onClose: () => setEditingChannel(void 0), runAction }, editingChannel?.id ?? "new-channel") : null
      ] });
    }
    return {
      FlowsPage,
      RolesPage,
      SkillsPage,
      CapabilitiesPage,
      RoleEditorModal,
      SkillCompareModal,
      SkillMetaModal,
      ChannelEditorModal,
      AssetsPage,
      MediaArtifact,
      MediaRunModal
    };
  }

  // src/client/styles.ts
  var STUDIO_CSS = `
.cs-shell {
  /* DESIGN.md v2 \u2014 warm charcoal & bone, adapted from the Retool reference. */
  --cs-bg: #e9ebdf;
  --cs-surface: #f4f4ee;
  --cs-surface2: #dfe0d4;
  --cs-overlay: #1c1c1b;
  --cs-border: rgba(21, 21, 21, .16);
  --cs-border-strong: rgba(21, 21, 21, .3);
  --cs-text: #151515;
  --cs-muted: #64645d;
  --cs-brand: #151515;
  --cs-success: #245f45;
  --cs-warn: #7a4f1e;
  --cs-error: #9d3e2e;
  --cs-idle: #77776e;
  --cs-brand-soft: color-mix(in srgb, var(--cs-brand) 7%, transparent);
  --cs-brand-soft-strong: color-mix(in srgb, var(--cs-brand) 14%, transparent);
  --cs-shadow: 0 16px 40px rgba(21, 21, 21, .12);
  --cs-shadow-soft: 0 1px 0 rgba(21, 21, 21, .04);
  --cs-on-brand: #f5f6f0;
  --cs-ink: #151515;
  --cs-ink-surface: #242424;
  --cs-ink-bone: #e9ebdf;
  --cs-ink-muted: #b6b8af;
  --cs-ink-border: #3f3f3d;
  --cs-sky: #d8e6f3;
  --cs-blue: #518dd2;
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 720px;
  overflow: hidden;
  background: var(--cs-bg);
  color: var(--cs-text);
  font-family: Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 14px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  text-align: left;
}
.cs-shell *, .cs-shell *::before, .cs-shell *::after { box-sizing: border-box; }
.cs-shell button, .cs-shell input, .cs-shell textarea, .cs-shell select { font: inherit; }
.cs-shell button { cursor: pointer; }
.cs-shell a:not(.cs-btn) { color: inherit; text-decoration: none; }
.cs-shell h1, .cs-shell h2, .cs-shell h3, .cs-shell h4, .cs-shell p { margin: 0; }
.cs-shell :focus-visible { outline: 2px solid var(--cs-brand); outline-offset: 2px; }
.cs-shell ::selection { background: var(--cs-brand-soft-strong); }

.cs-sidebar {
  position: relative;
  z-index: 2;
  display: flex;
  flex: 0 0 244px;
  flex-direction: column;
  width: 244px;
  height: 100%;
  padding: 22px 15px 16px;
  overflow-y: auto;
  border-right: 1px solid var(--cs-border);
  background: color-mix(in srgb, var(--cs-surface) 58%, var(--cs-bg));
}
.cs-brand {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 40px;
  padding: 0 6px;
  border-radius: 12px;
  background: transparent;
  border: 0;
  color: var(--cs-text);
  text-align: left;
}
.cs-brand:hover .cs-brandTitle { color: var(--cs-brand); }
.cs-brandMark {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  border-radius: 12px;
  color: var(--cs-on-brand);
  background: linear-gradient(145deg, var(--cs-brand), color-mix(in srgb, var(--cs-brand) 55%, var(--cs-success, #0ea5a4)));
  box-shadow: 0 6px 16px color-mix(in srgb, var(--cs-brand) 28%, transparent);
}
.cs-brandText { display: flex; flex-direction: column; line-height: 1.2; min-width: 0; }
.cs-brandTitle { font-size: 15px; font-weight: 750; letter-spacing: -.01em; transition: color .15s; }
.cs-brandSub { margin-top: 3px; color: var(--cs-muted); font-size: 11px; letter-spacing: .05em; }

.cs-newBtn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin-top: 22px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--cs-brand) 32%, var(--cs-border));
  border-radius: 12px;
  background: color-mix(in srgb, var(--cs-brand) 11%, var(--cs-surface));
  color: var(--cs-brand);
  font-weight: 700;
  transition: background .16s ease, transform .16s ease, box-shadow .16s ease;
}
.cs-newBtn:hover { background: color-mix(in srgb, var(--cs-brand) 17%, var(--cs-surface)); transform: translateY(-1px); box-shadow: var(--cs-shadow-soft); }
.cs-newBtn:active { transform: translateY(0); }

.cs-nav { display: flex; flex-direction: column; gap: 3px; margin-top: 22px; }
.cs-navItem {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 42px;
  padding: 9px 11px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: transparent;
  color: var(--cs-muted);
  font-weight: 560;
  text-align: left;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.cs-navItem:hover { background: color-mix(in srgb, var(--cs-text) 5%, transparent); color: var(--cs-text); }
.cs-navItem--active {
  background: var(--cs-brand-soft);
  border-color: color-mix(in srgb, var(--cs-brand) 16%, transparent);
  color: var(--cs-brand);
  font-weight: 700;
}
.cs-navItem--active:hover { background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-navIcon { display: grid; place-items: center; width: 20px; height: 20px; flex: 0 0 20px; }
.cs-navLabel { flex: 1; min-width: 0; font-size: 13.5px; }
.cs-navBadge {
  display: inline-grid;
  grid-auto-flow: column;
  place-items: center;
  gap: 3px;
  min-width: 19px;
  height: 19px;
  padding: 0 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--cs-brand) 15%, var(--cs-surface));
  color: var(--cs-brand);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
}
.cs-navBadgeUnit { font-size: 10px; font-weight: 600; letter-spacing: .01em; }
.cs-navItem:not(.cs-navItem--active) .cs-navBadge { background: color-mix(in srgb, var(--cs-muted) 11%, transparent); color: var(--cs-muted); }

.cs-sidebarFoot { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; margin-top: auto; padding: 18px 4px 0; }
.cs-localCard { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
.cs-localDot { width: 7px; height: 7px; flex: 0 0 7px; margin-top: 6px; border-radius: 50%; background: var(--cs-success); box-shadow: 0 0 0 3px color-mix(in srgb, var(--cs-success) 15%, transparent); }
.cs-localText { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cs-localTitle { font-size: 12px; font-weight: 650; }
.cs-localSub { color: var(--cs-muted); font-size: 11px; line-height: 1.45; }
.cs-refreshBtn, .cs-iconBtn {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--cs-muted);
  transition: background .15s, color .15s, border-color .15s;
}
.cs-refreshBtn:hover, .cs-iconBtn:hover { background: var(--cs-surface); border-color: var(--cs-border); color: var(--cs-text); }
.cs-refreshBtn:disabled { opacity: .45; cursor: wait; }

.cs-main { display: flex; flex: 1; flex-direction: column; min-width: 0; min-height: 0; height: 100%; }
.cs-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: 58px;
  padding: 18px 30px 0;
  flex: 0 0 auto;
}
.cs-crumb { display: flex; align-items: center; gap: 7px; min-width: 0; color: var(--cs-muted); font-size: 12px; letter-spacing: .015em; }
.cs-crumbSep { opacity: .42; }
.cs-crumbCurrent { color: var(--cs-text); font-weight: 650; }
.cs-topMeta { display: flex; align-items: center; gap: 10px; }
.cs-enginePill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px solid var(--cs-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--cs-surface) 65%, transparent);
  color: var(--cs-muted);
  font-size: 11.5px;
  white-space: nowrap;
}
.cs-pulseDot { width: 6px; height: 6px; border-radius: 50%; background: var(--cs-success); }
.cs-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 30px 42px; scrollbar-width: thin; }
.cs-page { width: 100%; max-width: 1320px; margin: 0 auto; }

.cs-viewHead { display: flex; align-items: flex-end; justify-content: space-between; gap: 22px; margin-bottom: 22px; }
.cs-viewTitleRow { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.cs-eyebrow { margin-bottom: 6px; color: var(--cs-brand); font-size: 11px; font-weight: 750; letter-spacing: .12em; text-transform: uppercase; }
.cs-viewTitle { font-size: 28px; font-weight: 760; letter-spacing: -.025em; line-height: 1.25; }
.cs-viewSub { max-width: 720px; margin-top: 7px; color: var(--cs-muted); font-size: 13.5px; line-height: 1.7; }
.cs-headActions { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }

.cs-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 36px;
  padding: 8px 13px;
  border: 1px solid var(--cs-border);
  border-radius: 10px;
  background: var(--cs-surface);
  color: var(--cs-text);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.2;
  text-decoration: none;
  white-space: nowrap;
  transition: background .15s ease, border-color .15s ease, transform .15s ease, box-shadow .15s ease, opacity .15s ease;
}
.cs-btn:hover { border-color: var(--cs-border-strong); background: var(--cs-surface2); transform: translateY(-1px); }
.cs-btn:active { transform: translateY(0); }
.cs-btn:disabled { opacity: .45; cursor: not-allowed; transform: none; box-shadow: none; }
.cs-btn--primary {
  border-color: var(--cs-brand);
  background: var(--cs-brand);
  color: var(--cs-on-brand);
  box-shadow: 0 8px 20px color-mix(in srgb, var(--cs-brand) 23%, transparent);
}
.cs-btn--primary:hover { background: color-mix(in srgb, var(--cs-brand) 86%, var(--cs-text)); border-color: var(--cs-brand); }
.cs-btn--subtle { border-color: transparent; background: transparent; color: var(--cs-muted); }
.cs-btn--subtle:hover { background: color-mix(in srgb, var(--cs-text) 6%, transparent); border-color: transparent; color: var(--cs-text); }
.cs-btn--danger { border-color: color-mix(in srgb, var(--cs-error) 28%, var(--cs-border)); background: color-mix(in srgb, var(--cs-error) 8%, var(--cs-surface)); color: var(--cs-error); }
.cs-btn--sm { min-height: 30px; padding: 6px 10px; border-radius: 9px; font-size: 12px; }
.cs-btn--wide { width: 100%; }
.cs-btn--iconOnly { width: 34px; min-height: 34px; padding: 0; }
.cs-btn .cs-spin { animation: cs-spin 1s linear infinite; }

.cs-hero {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  min-height: 242px;
  padding: 32px 34px;
  overflow: hidden;
  border: 1px solid var(--cs-border);
  border-radius: 26px;
  background:
    radial-gradient(120% 160% at 100% 0%, color-mix(in srgb, var(--cs-success) 11%, transparent) 0%, transparent 48%),
    linear-gradient(122deg, color-mix(in srgb, var(--cs-brand) 15%, var(--cs-surface)) 0%, var(--cs-surface) 58%, color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface)) 100%);
  box-shadow: var(--cs-shadow-soft);
}
.cs-heroGlow { position: absolute; z-index: 0; width: 240px; height: 240px; border-radius: 50%; pointer-events: none; background: color-mix(in srgb, var(--cs-brand) 13%, transparent); filter: blur(2px); }
.cs-heroGlow--one { top: -124px; right: 80px; }
.cs-heroGlow--two { right: -90px; bottom: -150px; width: 300px; height: 300px; background: color-mix(in srgb, var(--cs-success) 10%, transparent); }
.cs-heroMain { position: relative; z-index: 1; max-width: 700px; }
.cs-heroKicker { display: inline-flex; align-items: center; gap: 7px; padding: 5px 9px; border: 1px solid color-mix(in srgb, var(--cs-brand) 22%, var(--cs-border)); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface) 55%, transparent); color: var(--cs-brand); font-size: 11.5px; font-weight: 700; letter-spacing: .03em; }
.cs-heroTitle { max-width: 670px; margin-top: 17px; font-size: clamp(30px, 4.1vw, 46px); font-weight: 780; letter-spacing: -.04em; line-height: 1.14; }
.cs-heroText { max-width: 590px; margin-top: 12px; color: var(--cs-muted); font-size: 14px; line-height: 1.72; }
.cs-heroActions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 22px; }
.cs-heroTeam { display: flex; align-items: center; gap: 10px; margin-top: 18px; color: var(--cs-muted); font-size: 12px; }
.cs-avatarStack { display: flex; padding-left: 3px; }
.cs-avatar {
  display: inline-grid;
  place-items: center;
  width: 27px;
  height: 27px;
  flex: 0 0 27px;
  margin-left: -6px;
  border: 2px solid var(--cs-surface);
  border-radius: 50%;
  background: var(--cs-tone, var(--cs-brand));
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}
.cs-avatar:first-child { margin-left: 0; }
.cs-avatar--big { width: 48px; height: 48px; flex-basis: 48px; margin-left: 0; border: 0; border-radius: 15px; font-size: 19px; }
.cs-avatar--role { width: 44px; height: 44px; flex-basis: 44px; margin-left: 0; border-radius: 14px; font-size: 17px; }
.cs-heroPanel { position: relative; z-index: 1; flex: 0 0 224px; padding: 17px; border: 1px solid color-mix(in srgb, var(--cs-border) 90%, transparent); border-radius: 18px; background: color-mix(in srgb, var(--cs-surface) 76%, transparent); box-shadow: var(--cs-shadow-soft); backdrop-filter: blur(8px); }
.cs-heroPanelLabel { color: var(--cs-muted); font-size: 11.5px; font-weight: 650; letter-spacing: .04em; }
.cs-heroPanelValue { margin-top: 5px; font-size: 32px; font-weight: 770; letter-spacing: -.04em; line-height: 1.1; }
.cs-heroPanelText { margin-top: 5px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-heroPanelBtns { display: flex; align-items: center; gap: 8px; margin-top: 12px; }
.cs-heroPanelBtn { width: 100%; }

.cs-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 13px; margin-top: 16px; }
.cs-metric { display: flex; align-items: flex-start; gap: 12px; min-width: 0; padding: 15px 16px; border: 1px solid var(--cs-border); border-radius: 17px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-metricIcon { display: grid; place-items: center; width: 36px; height: 36px; flex: 0 0 36px; border-radius: 11px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 12%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
.cs-metricBody { min-width: 0; }
.cs-metricLabel { color: var(--cs-muted); font-size: 12px; font-weight: 560; }
.cs-metricValue { margin-top: 3px; font-size: 26px; font-weight: 760; letter-spacing: -.035em; line-height: 1.15; }
.cs-metricSub { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.cs-dashboardGrid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(300px, .85fr); gap: 16px; align-items: start; margin-top: 16px; }
.cs-gridTwo { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(280px, .85fr); gap: 16px; align-items: start; }
.cs-card { min-width: 0; padding: 21px; border: 1px solid var(--cs-border); border-radius: 20px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-card--flush { padding: 7px; }
.cs-card--tinted { background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface)); }
.cs-stack { display: flex; flex-direction: column; gap: 16px; }
.cs-cardHeader { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 14px; }
.cs-cardTitleGroup { min-width: 0; }
.cs-cardTitle { font-size: 15px; font-weight: 720; letter-spacing: -.01em; }
.cs-cardSub { margin-top: 4px; color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
.cs-cardAction { flex: 0 0 auto; }
.cs-linkBtn { display: inline-flex; align-items: center; gap: 4px; padding: 3px 0; border: 0; background: transparent; color: var(--cs-brand); font-size: 12px; font-weight: 650; }
.cs-linkBtn:hover { text-decoration: underline; text-underline-offset: 3px; }

.cs-pipelineList { display: flex; flex-direction: column; gap: 2px; }
.cs-projRow {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-width: 0;
  padding: 10px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: transparent;
  color: var(--cs-text);
  text-align: left;
  transition: background .15s ease, border-color .15s ease, transform .15s ease;
}
.cs-projRow:hover { background: var(--cs-surface2); border-color: var(--cs-border); transform: translateX(2px); }
.cs-cover {
  position: relative;
  display: grid;
  place-items: center;
  width: 58px;
  height: 58px;
  flex: 0 0 58px;
  overflow: hidden;
  border-radius: 14px;
  background:
    radial-gradient(95% 95% at 100% 0%, color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 32%, transparent) 0%, transparent 62%),
    color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 11%, var(--cs-surface2));
  color: var(--cs-tone, var(--cs-brand));
  font-size: 23px;
  font-weight: 780;
}
.cs-cover::after { position: absolute; right: -16px; bottom: -25px; width: 56px; height: 56px; border: 1px solid currentColor; border-radius: 50%; content: ""; opacity: .22; }
.cs-coverGlyph { position: relative; z-index: 1; }
.cs-cover--big { width: 76px; height: 76px; flex-basis: 76px; border-radius: 17px; font-size: 30px; }
.cs-coverLabel { position: absolute; right: 8px; bottom: 5px; z-index: 2; color: var(--cs-muted); font-size: 10px; font-weight: 650; }
.cs-projBody { flex: 1; min-width: 0; }
.cs-projTop { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cs-projTitle { flex: 1; min-width: 0; overflow: hidden; color: var(--cs-text); font-size: 13.5px; font-weight: 680; text-overflow: ellipsis; white-space: nowrap; }
.cs-projDesc { display: -webkit-box; margin-top: 3px; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.55; -webkit-box-orient: vertical; -webkit-line-clamp: 1; }
.cs-projMeta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 7px; color: var(--cs-muted); font-size: 11px; }
.cs-projArrow { display: grid; place-items: center; width: 25px; height: 25px; flex: 0 0 25px; color: var(--cs-muted); opacity: .55; }
.cs-filterBar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 15px; }
.cs-searchBox { position: relative; flex: 1 1 240px; max-width: 360px; }
.cs-searchIcon { position: absolute; top: 50%; left: 12px; color: var(--cs-muted); transform: translateY(-50%); pointer-events: none; }
.cs-searchInput { width: 100%; height: 38px; padding: 8px 12px 8px 36px; border: 1px solid var(--cs-border); border-radius: 11px; outline: none; background: var(--cs-surface); color: var(--cs-text); font-size: 13px; }
.cs-searchInput:focus { border-color: color-mix(in srgb, var(--cs-brand) 55%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); }
.cs-filterPills { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.cs-filterPill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--cs-muted); font-size: 12px; font-weight: 600; }
.cs-filterPill:hover { background: color-mix(in srgb, var(--cs-text) 5%, transparent); color: var(--cs-text); }
.cs-filterPill--active { border-color: color-mix(in srgb, var(--cs-brand) 20%, transparent); background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-filterCount { color: inherit; font-size: 11px; opacity: .7; }

.cs-projectList { display: flex; flex-direction: column; gap: 9px; }
.cs-projectRow { display: flex; align-items: center; gap: 16px; width: 100%; min-width: 0; padding: 15px; border: 1px solid var(--cs-border); border-radius: 18px; background: var(--cs-surface); color: var(--cs-text); text-align: left; box-shadow: var(--cs-shadow-soft); transition: border-color .15s, box-shadow .15s, transform .15s; }
.cs-projectRow:hover { border-color: color-mix(in srgb, var(--cs-brand) 32%, var(--cs-border)); box-shadow: var(--cs-shadow); transform: translateY(-2px); }
.cs-projectRowBody { flex: 1; min-width: 0; }
.cs-projectRowTitle { margin-top: 6px; font-size: 16px; font-weight: 710; letter-spacing: -.015em; line-height: 1.4; }
.cs-projectRowDesc { display: -webkit-box; margin-top: 5px; overflow: hidden; color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.cs-projectRowMeta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 10px; color: var(--cs-muted); font-size: 11.5px; }
.cs-projectRowSide { display: flex; align-items: center; gap: 10px; flex: 0 0 auto; }

.cs-chip { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 3px 8px; border: 1px solid var(--cs-border); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 70%, transparent); color: var(--cs-muted); font-size: 11px; line-height: 1.45; white-space: nowrap; }
.cs-chip--brand { border-color: color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-chip--tone { border-color: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 20%, var(--cs-border)); background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 9%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
.cs-chip--sm { padding: 2px 6px; font-size: 10.5px; }
.cs-chipIcon { width: 8px; height: 8px; flex: 0 0 8px; border-radius: 50%; background: var(--cs-tone, currentColor); }
.cs-badge { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border: 1px solid transparent; border-radius: 999px; font-size: 11px; font-weight: 650; line-height: 1.4; white-space: nowrap; }
.cs-badge::before { width: 5px; height: 5px; flex: 0 0 5px; border-radius: 50%; background: currentColor; content: ""; }
.cs-badge--neutral { background: color-mix(in srgb, var(--cs-idle) 12%, transparent); color: var(--cs-muted); }
.cs-badge--brand { background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-badge--info { background: color-mix(in srgb, var(--cs-brand) 9%, transparent); color: var(--cs-brand); }
.cs-badge--success { background: color-mix(in srgb, var(--cs-success) 11%, transparent); color: var(--cs-success); }
.cs-badge--warning { background: color-mix(in srgb, var(--cs-warn) 12%, transparent); color: var(--cs-warn); }
.cs-badge--danger { background: color-mix(in srgb, var(--cs-error) 11%, transparent); color: var(--cs-error); }
.cs-metaText { color: var(--cs-muted); font-size: 11.5px; }

.cs-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 220px; padding: 30px 18px; border: 1px dashed var(--cs-border-strong); border-radius: 17px; background: color-mix(in srgb, var(--cs-surface2) 60%, transparent); text-align: center; }
.cs-emptyIcon { display: grid; place-items: center; width: 46px; height: 46px; margin-bottom: 12px; border-radius: 14px; background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-emptyTitle { font-size: 14px; font-weight: 700; }
.cs-emptyText { max-width: 420px; margin-top: 6px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
.cs-empty .cs-btn { margin-top: 15px; }

.cs-taskList { display: flex; flex-direction: column; gap: 7px; }
.cs-task { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px; border: 1px solid transparent; border-radius: 12px; background: transparent; color: var(--cs-text); text-align: left; }
.cs-task:hover { border-color: var(--cs-border); background: var(--cs-surface2); }
.cs-taskIcon { display: grid; place-items: center; width: 32px; height: 32px; flex: 0 0 32px; border-radius: 10px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 12%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
.cs-taskBody { flex: 1; min-width: 0; }
.cs-taskTitle { font-size: 12.5px; font-weight: 680; }
.cs-taskSub { margin-top: 2px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.45; }
.cs-taskArrow { color: var(--cs-muted); opacity: .6; }

.cs-activityList { display: flex; flex-direction: column; }
.cs-activity { display: flex; align-items: flex-start; gap: 11px; width: 100%; padding: 10px 2px; border: 0; border-bottom: 1px solid color-mix(in srgb, var(--cs-border) 65%, transparent); background: transparent; color: var(--cs-text); text-align: left; }
.cs-activity:last-child { border-bottom: 0; padding-bottom: 2px; }
button.cs-activity:hover .cs-activityText { color: var(--cs-brand); }
.cs-activityDot { display: grid; place-items: center; width: 26px; height: 26px; flex: 0 0 26px; border-radius: 9px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 10%, var(--cs-surface2)); color: var(--cs-tone, var(--cs-brand)); }
.cs-activityBody { flex: 1; min-width: 0; }
.cs-activityText { font-size: 12.5px; line-height: 1.55; transition: color .15s; }
.cs-activityTime { margin-top: 2px; color: var(--cs-muted); font-size: 11px; }

.cs-stages { display: flex; align-items: flex-start; gap: 0; margin: 18px 2px 22px; overflow-x: auto; padding-bottom: 2px; }
.cs-stage { display: flex; flex: 1; align-items: flex-start; min-width: 96px; }
.cs-stageInner { display: flex; flex: 0 0 auto; flex-direction: column; align-items: center; gap: 6px; min-width: 62px; }
.cs-stageDot { display: grid; place-items: center; width: 25px; height: 25px; border: 1px solid var(--cs-border-strong); border-radius: 50%; background: var(--cs-surface); color: var(--cs-muted); font-size: 10px; font-weight: 700; transition: background .15s, border-color .15s, color .15s; }
.cs-stage--done .cs-stageDot { border-color: color-mix(in srgb, var(--cs-success) 40%, var(--cs-border)); background: color-mix(in srgb, var(--cs-success) 13%, var(--cs-surface)); color: var(--cs-success); }
.cs-stage--active .cs-stageDot { border-color: var(--cs-brand); background: var(--cs-brand); color: var(--cs-on-brand); box-shadow: 0 0 0 4px var(--cs-brand-soft); }
.cs-stage--error .cs-stageDot { border-color: var(--cs-error); background: color-mix(in srgb, var(--cs-error) 12%, var(--cs-surface)); color: var(--cs-error); }
.cs-stageLabel { color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
.cs-stage--done .cs-stageLabel { color: var(--cs-text); }
.cs-stage--active .cs-stageLabel { color: var(--cs-brand); font-weight: 700; }
.cs-stageLine { flex: 1; height: 1px; margin-top: 12px; background: var(--cs-border); }
.cs-stageLine--done { background: color-mix(in srgb, var(--cs-success) 45%, var(--cs-border)); }

.cs-detailHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; flex-wrap: wrap; margin-bottom: 6px; }
.cs-detailHeadMain { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.cs-backBtn { display: inline-grid; place-items: center; width: 34px; height: 34px; flex: 0 0 34px; margin-top: 2px; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface); color: var(--cs-muted); }
.cs-backBtn:hover { color: var(--cs-text); border-color: var(--cs-border-strong); background: var(--cs-surface2); }
.cs-detailTitleWrap { min-width: 0; }
.cs-detailTitle { max-width: 840px; font-size: clamp(22px, 2.5vw, 31px); font-weight: 770; letter-spacing: -.03em; line-height: 1.3; }
.cs-detailMeta { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
.cs-detailActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cs-detailGrid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(286px, .75fr); gap: 16px; align-items: start; }
.cs-mainColumn, .cs-sideColumn { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.cs-masterThesis { display: flex; gap: 11px; margin-bottom: 14px; padding: 11px 13px; border: 1px solid color-mix(in srgb, var(--cs-brand) 16%, var(--cs-border)); border-radius: 13px; background: color-mix(in srgb, var(--cs-brand) 6%, var(--cs-surface)); }
.cs-quoteBar { width: 3px; flex: 0 0 3px; border-radius: 2px; background: var(--cs-brand); }
.cs-masterThesisText { font-size: 13.5px; font-weight: 640; line-height: 1.7; }
.cs-masterBody { color: var(--cs-text); font-size: 13.5px; line-height: 1.95; white-space: pre-wrap; overflow-wrap: anywhere; }
.cs-smallNote { margin-top: 11px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; }
.cs-sourceList { display: flex; flex-direction: column; gap: 7px; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
.cs-sourceTitle { color: var(--cs-muted); font-size: 11px; font-weight: 700; letter-spacing: .04em; }
.cs-sourceCard { display: flex; align-items: flex-start; gap: 9px; padding: 8px 10px; border-radius: 10px; background: var(--cs-surface2); }
.cs-sourceIcon { display: grid; place-items: center; width: 22px; height: 22px; flex: 0 0 22px; border-radius: 7px; background: color-mix(in srgb, var(--cs-brand) 11%, var(--cs-surface)); color: var(--cs-brand); }
.cs-sourceName { font-size: 12px; font-weight: 620; }
.cs-sourceNote { margin-top: 2px; color: var(--cs-muted); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }
.cs-sourceUrl { color: var(--cs-brand); text-decoration: underline; text-underline-offset: 2px; }

.cs-channelTabs { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; padding-bottom: 14px; border-bottom: 1px solid var(--cs-border); }
.cs-channelTab { display: inline-flex; align-items: center; gap: 7px; padding: 6px 10px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--cs-muted); font-size: 12px; font-weight: 600; }
.cs-channelTab:hover { background: var(--cs-surface2); color: var(--cs-text); }
.cs-channelTab--active { border-color: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 22%, var(--cs-border)); background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 9%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
.cs-channelDot { width: 8px; height: 8px; border-radius: 50%; background: var(--cs-tone, var(--cs-brand)); }
.cs-variantTitle { margin-top: 17px; font-size: 19px; font-weight: 740; letter-spacing: -.015em; line-height: 1.45; overflow-wrap: anywhere; }
.cs-variantBody { margin-top: 11px; color: var(--cs-text); font-size: 13.5px; line-height: 1.9; white-space: pre-wrap; overflow-wrap: anywhere; }
.cs-hashtags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.cs-hashtag { padding: 3px 8px; border-radius: 7px; background: color-mix(in srgb, var(--cs-brand) 8%, var(--cs-surface2)); color: var(--cs-brand); font-size: 11.5px; }
.cs-reviewTop { display: flex; align-items: center; gap: 13px; margin-bottom: 14px; }
.cs-scoreRing { display: grid; place-items: center; width: 68px; height: 68px; flex: 0 0 68px; border-radius: 50%; background: conic-gradient(var(--cs-tone, var(--cs-success)) var(--cs-score, 100%), var(--cs-border) 0); }
.cs-scoreInner { display: flex; align-items: baseline; justify-content: center; gap: 1px; width: 54px; height: 54px; border-radius: 50%; background: var(--cs-surface); padding-top: 19px; }
.cs-scoreValue { font-size: 18px; font-weight: 760; letter-spacing: -.04em; line-height: 1; }
.cs-scoreLabel { font-size: 9.5px; color: var(--cs-muted); letter-spacing: -.02em; }
.cs-reviewSummary { font-size: 13px; font-weight: 640; line-height: 1.6; }
.cs-reviewSub { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; }
.cs-issueList { display: flex; flex-direction: column; gap: 8px; }
.cs-issue { padding: 10px 11px; border-left: 2px solid var(--cs-tone, var(--cs-warn)); border-radius: 0 10px 10px 0; background: color-mix(in srgb, var(--cs-tone, var(--cs-warn)) 7%, var(--cs-surface2)); }
.cs-issue--error { --cs-tone: var(--cs-error); }
.cs-issue--warning { --cs-tone: var(--cs-warn); }
.cs-issueHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; color: var(--cs-tone); font-size: 12px; font-weight: 700; }
.cs-issueMsg { margin-top: 3px; color: var(--cs-text); font-size: 12px; line-height: 1.55; }
.cs-issueSuggestion { margin-top: 4px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }
.cs-emptyIssues { display: flex; align-items: flex-start; gap: 9px; padding: 11px; border: 1px solid color-mix(in srgb, var(--cs-success) 23%, var(--cs-border)); border-radius: 12px; background: color-mix(in srgb, var(--cs-success) 6%, var(--cs-surface2)); }
.cs-emptyIssues .cs-issueCheck { display: grid; place-items: center; width: 22px; height: 22px; flex: 0 0 22px; border-radius: 50%; background: color-mix(in srgb, var(--cs-success) 15%, var(--cs-surface)); color: var(--cs-success); }
.cs-confirmPanel { margin-top: 15px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
.cs-confirmLabel { color: var(--cs-muted); font-size: 11px; font-weight: 700; letter-spacing: .04em; }
.cs-confirmTitle { margin-top: 4px; font-size: 14px; font-weight: 700; }
.cs-confirmText { margin-top: 4px; color: var(--cs-muted); font-size: 12px; line-height: 1.65; }
.cs-confirmActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
.cs-approvalBox { margin-top: 12px; padding: 11px; border: 1px solid color-mix(in srgb, var(--cs-success) 22%, var(--cs-border)); border-radius: 12px; background: color-mix(in srgb, var(--cs-success) 6%, var(--cs-surface2)); }
.cs-approvalBy { display: flex; align-items: center; gap: 6px; color: var(--cs-success); font-size: 12px; font-weight: 700; }
.cs-approvalNote { margin-top: 4px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }
.cs-exportBox { margin-top: 11px; padding: 11px; border: 1px solid color-mix(in srgb, var(--cs-brand) 20%, var(--cs-border)); border-radius: 12px; background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface2)); }
.cs-exportName { font-size: 12px; font-weight: 700; }
.cs-exportMeta { margin-top: 3px; color: var(--cs-muted); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }

.cs-flowHero { padding: 23px; border: 1px solid color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); border-radius: 22px; background: linear-gradient(120deg, color-mix(in srgb, var(--cs-brand) 10%, var(--cs-surface)), var(--cs-surface) 65%, color-mix(in srgb, var(--cs-success) 5%, var(--cs-surface))); }
.cs-flowHeroHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 15px; flex-wrap: wrap; }
.cs-flowHeroTitle { margin-top: 4px; font-size: 20px; font-weight: 750; letter-spacing: -.02em; }
.cs-flowHeroDesc { max-width: 700px; margin-top: 5px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
.cs-flowStages { display: flex; align-items: stretch; gap: 0; margin-top: 22px; overflow-x: auto; padding-bottom: 2px; }
.cs-flowStage { position: relative; flex: 1; min-width: 126px; padding: 13px 12px; border: 1px solid var(--cs-border); border-radius: 13px; background: color-mix(in srgb, var(--cs-surface) 82%, transparent); }
.cs-flowStage + .cs-flowStage { margin-left: 11px; }
.cs-flowStage + .cs-flowStage::before { position: absolute; top: 50%; left: -12px; width: 12px; border-top: 1px dashed var(--cs-border-strong); content: ""; }
.cs-flowStageNum { display: grid; place-items: center; width: 23px; height: 23px; border-radius: 7px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 11px; font-weight: 750; }
.cs-flowStage--human { border-color: color-mix(in srgb, var(--cs-warn) 28%, var(--cs-border)); background: color-mix(in srgb, var(--cs-warn) 5%, var(--cs-surface)); }
.cs-flowStage--human .cs-flowStageNum { background: color-mix(in srgb, var(--cs-warn) 14%, var(--cs-surface)); color: var(--cs-warn); }
.cs-flowStageTitle { margin-top: 9px; font-size: 12.5px; font-weight: 700; }
.cs-flowStageRole { margin-top: 4px; color: var(--cs-brand); font-size: 11px; font-weight: 650; }
.cs-flowStageDesc { margin-top: 5px; color: var(--cs-muted); font-size: 11px; line-height: 1.55; }
.cs-flowStage--human .cs-flowStageRole { color: var(--cs-warn); }
.cs-runsList { display: flex; flex-direction: column; gap: 10px; }
.cs-runCard { padding: 17px; border: 1px solid var(--cs-border); border-radius: 17px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-runHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.cs-runTitleWrap { min-width: 0; }
.cs-runTitle { font-size: 14px; font-weight: 700; line-height: 1.5; }
.cs-runMeta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 4px; color: var(--cs-muted); font-size: 11.5px; }
.cs-runSteps { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 13px; }
.cs-runStep { display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border: 1px solid var(--cs-border); border-radius: 999px; background: var(--cs-surface2); color: var(--cs-muted); font-size: 11px; }
.cs-runStepDot { width: 6px; height: 6px; border-radius: 50%; background: var(--cs-border-strong); }
.cs-runStep--done { color: var(--cs-success); border-color: color-mix(in srgb, var(--cs-success) 18%, var(--cs-border)); background: color-mix(in srgb, var(--cs-success) 5%, var(--cs-surface2)); }
.cs-runStep--done .cs-runStepDot { background: var(--cs-success); }
.cs-runStep--active { color: var(--cs-brand); border-color: color-mix(in srgb, var(--cs-brand) 25%, var(--cs-border)); background: var(--cs-brand-soft); font-weight: 650; }
.cs-runStep--active .cs-runStepDot { background: var(--cs-brand); }
.cs-runStep--waiting { color: var(--cs-muted); }
.cs-runStep--error { color: var(--cs-error); border-color: color-mix(in srgb, var(--cs-error) 20%, var(--cs-border)); background: color-mix(in srgb, var(--cs-error) 5%, var(--cs-surface2)); }
.cs-runStep--error .cs-runStepDot { background: var(--cs-error); }
.cs-runDetail { margin-top: 12px; padding: 9px 11px; border-radius: 10px; background: var(--cs-surface2); color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-runFoot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 11px; }

.cs-roleGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 14px; }
.cs-roleCard { display: flex; flex-direction: column; min-width: 0; padding: 18px; border: 1px solid var(--cs-border); border-radius: 18px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-roleHead { display: flex; align-items: flex-start; gap: 11px; }
.cs-roleName { padding-top: 1px; font-size: 15px; font-weight: 720; letter-spacing: -.01em; }
.cs-roleTagline { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }
.cs-roleDesc { display: -webkit-box; min-height: 42px; margin-top: 12px; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.65; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.cs-roleMeta { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 12px; }
.cs-roleFooter { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 15px; }
.cs-roleRevision { color: var(--cs-muted); font-size: 11px; }

.cs-skillLayout { display: grid; grid-template-columns: 282px minmax(0, 1fr); gap: 16px; align-items: start; }
.cs-skillList { display: flex; flex-direction: column; gap: 5px; padding: 6px; border: 1px solid var(--cs-border); border-radius: 18px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-skillItem { display: flex; align-items: flex-start; gap: 10px; width: 100%; padding: 11px 10px; border: 1px solid transparent; border-radius: 12px; background: transparent; color: var(--cs-text); text-align: left; }
.cs-skillItem:hover { background: var(--cs-surface2); }
.cs-skillItem--active { border-color: color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); background: var(--cs-brand-soft); }
.cs-skillIcon { display: grid; place-items: center; width: 33px; height: 33px; flex: 0 0 33px; border-radius: 10px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 12%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
.cs-skillInfo { flex: 1; min-width: 0; }
.cs-skillName { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 680; }
.cs-skillMeta { margin-top: 3px; color: var(--cs-muted); font-size: 11px; line-height: 1.5; }
.cs-skillDirty { width: 6px; height: 6px; flex: 0 0 6px; border-radius: 50%; background: var(--cs-warn); }
.cs-editorHeader { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
.cs-editorTitle { font-size: 19px; font-weight: 750; letter-spacing: -.02em; }
.cs-editorDesc { margin-top: 5px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; }
.cs-editorActions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.cs-editorMeta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: 12px; }
.cs-textarea.cs-textarea--code { min-height: 330px; padding: 14px 15px; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace; font-size: 12.5px; line-height: 1.8; tab-size: 2; }
.cs-skillFooter { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 12px; }
.cs-diffStat { display: inline-flex; align-items: center; gap: 5px; color: var(--cs-muted); font-size: 11.5px; }
.cs-diffAdd { color: var(--cs-success); }
.cs-diffRemove { color: var(--cs-error); }
.cs-versionList { display: flex; flex-direction: column; gap: 0; margin-top: 19px; padding-top: 15px; border-top: 1px solid var(--cs-border); }
.cs-versionItem { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid color-mix(in srgb, var(--cs-border) 65%, transparent); }
.cs-versionItem:last-child { border-bottom: 0; }
.cs-versionNum { display: inline-grid; place-items: center; min-width: 35px; height: 22px; border-radius: 7px; background: var(--cs-surface2); color: var(--cs-muted); font-size: 11px; font-weight: 700; }
.cs-versionItem--current .cs-versionNum { background: color-mix(in srgb, var(--cs-success) 12%, var(--cs-surface2)); color: var(--cs-success); }
.cs-versionBody { flex: 1; min-width: 0; }
.cs-versionNote { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-versionTime { color: var(--cs-muted); font-size: 11px; }

.cs-capSection { margin-top: 24px; }
.cs-sectionHead { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.cs-sectionTitle { font-size: 16px; font-weight: 730; letter-spacing: -.01em; }
.cs-sectionSub { margin-top: 3px; color: var(--cs-muted); font-size: 12px; }
.cs-capGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 13px; }
.cs-modelCard { display: flex; flex-direction: column; min-width: 0; padding: 17px; border: 1px solid var(--cs-border); border-radius: 17px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-modelHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.cs-modelIcon { display: grid; place-items: center; width: 35px; height: 35px; border-radius: 11px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 11%, var(--cs-surface2)); color: var(--cs-tone, var(--cs-brand)); }
.cs-modelName { margin-top: 12px; font-size: 14px; font-weight: 700; }
.cs-modelProvider { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; }
.cs-modelDesc { margin-top: 10px; color: var(--cs-text); font-size: 12px; line-height: 1.65; }
.cs-modelNote { margin-top: 6px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; }
.cs-channelGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 13px; }
.cs-channelCard { min-width: 0; padding: 17px; border: 1px solid var(--cs-border); border-radius: 17px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-channelHead { display: flex; align-items: flex-start; gap: 10px; }
.cs-channelName { font-size: 14px; font-weight: 700; }
.cs-channelFormat { margin-top: 2px; color: var(--cs-muted); font-size: 11.5px; }
.cs-channelDesc { margin-top: 10px; color: var(--cs-text); font-size: 12px; line-height: 1.65; }
.cs-ruleList { display: flex; flex-direction: column; gap: 4px; margin: 11px 0 0; padding: 0; list-style: none; }
.cs-ruleItem { display: flex; align-items: flex-start; gap: 6px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }
.cs-ruleItem::before { width: 4px; height: 4px; flex: 0 0 4px; margin-top: 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-brand)); content: ""; }
.cs-callout { display: flex; align-items: flex-start; gap: 11px; padding: 14px 16px; border: 1px solid color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); border-radius: 15px; background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface)); }
.cs-calloutIcon { display: grid; place-items: center; width: 28px; height: 28px; flex: 0 0 28px; border-radius: 9px; background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-calloutTitle { font-size: 12.5px; font-weight: 680; }
.cs-calloutText { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.65; }

.cs-chipRow { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.cs-variantHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-top: 17px; }
.cs-variantHead .cs-variantTitle { margin-top: 0; }
.cs-projectRowBody, .cs-taskBody, .cs-activityBody, .cs-skillInfo { display: block; }
.cs-projectRowTitle, .cs-taskTitle, .cs-taskSub, .cs-activityText, .cs-activityTime, .cs-skillMeta { display: block; }

.cs-modalBackdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; background: color-mix(in srgb, var(--cs-text) 37%, transparent); backdrop-filter: blur(4px); animation: cs-fade .16s ease-out; }
.cs-modal { display: flex; flex-direction: column; width: min(580px, 100%); max-height: min(86vh, 860px); overflow: hidden; border: 1px solid var(--cs-border); border-radius: 22px; background: var(--cs-overlay); color: var(--cs-text); box-shadow: 0 28px 90px color-mix(in srgb, var(--cs-text) 28%, transparent); animation: cs-rise .18s ease-out; outline: none; }
.cs-modal--wide { width: min(760px, 100%); }
.cs-modalHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 15px; padding: 22px 23px 0; }
.cs-modalTitle { font-size: 20px; font-weight: 760; letter-spacing: -.025em; line-height: 1.3; }
.cs-modalSubtitle { margin-top: 5px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-modalClose { display: inline-grid; place-items: center; width: 31px; height: 31px; flex: 0 0 31px; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--cs-muted); }
.cs-modalClose:hover { border-color: var(--cs-border); background: var(--cs-surface2); color: var(--cs-text); }
.cs-modalForm { display: flex; flex-direction: column; min-height: 0; }
.cs-modalBody { display: flex; flex-direction: column; gap: 14px; padding: 19px 23px 4px; overflow-y: auto; }
.cs-modalFoot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; padding: 17px 23px 22px; }
.cs-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.cs-fieldLabel { color: var(--cs-text); font-size: 12px; font-weight: 680; }
.cs-fieldHint { color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }
.cs-input, .cs-textarea { width: 100%; border: 1px solid var(--cs-border); border-radius: 11px; outline: none; background: var(--cs-surface2); color: var(--cs-text); font-size: 13px; line-height: 1.6; transition: border-color .15s, box-shadow .15s; }
.cs-input { height: 39px; padding: 8px 11px; }
.cs-textarea { min-height: 92px; padding: 9px 11px; resize: vertical; }
.cs-input::placeholder, .cs-textarea::placeholder { color: color-mix(in srgb, var(--cs-muted) 72%, transparent); }
.cs-input:focus, .cs-textarea:focus { border-color: color-mix(in srgb, var(--cs-brand) 55%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); }
.cs-srOnly { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.cs-formGrid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.cs-choiceRow { display: flex; flex-wrap: wrap; gap: 7px; }
.cs-choice { display: flex; align-items: flex-start; gap: 8px; min-width: 150px; flex: 1; padding: 9px 10px; border: 1px solid var(--cs-border); border-radius: 11px; background: var(--cs-surface2); cursor: pointer; transition: border-color .15s, background .15s; }
.cs-choice:hover { border-color: var(--cs-border-strong); }
.cs-choice--active { border-color: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 38%, var(--cs-border)); background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 8%, var(--cs-surface2)); }
.cs-choice input { margin: 3px 0 0; accent-color: var(--cs-brand); }
.cs-choiceLabel { display: block; font-size: 12px; font-weight: 680; }
.cs-choiceDesc { display: block; margin-top: 2px; color: var(--cs-muted); font-size: 11px; line-height: 1.45; }
.cs-modalText { color: var(--cs-muted); font-size: 12.5px; line-height: 1.75; }
.cs-modalSummary { padding: 12px 13px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface2); }
.cs-modalSummaryTitle { font-size: 13px; font-weight: 700; }
.cs-modalSummaryMeta { margin-top: 4px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }

.cs-toast { position: fixed; z-index: 1200; bottom: 26px; left: 50%; display: flex; align-items: flex-start; gap: 8px; max-width: min(520px, calc(100% - 34px)); padding: 10px 14px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-overlay); color: var(--cs-text); box-shadow: 0 12px 36px color-mix(in srgb, var(--cs-text) 18%, transparent); font-size: 12.5px; line-height: 1.55; transform: translateX(-50%); animation: cs-rise .18s ease-out; }
.cs-toast--success { border-color: color-mix(in srgb, var(--cs-success) 28%, var(--cs-border)); }
.cs-toast--error { border-color: color-mix(in srgb, var(--cs-error) 30%, var(--cs-border)); }
.cs-toastIcon { display: grid; place-items: center; width: 19px; height: 19px; flex: 0 0 19px; margin-top: 1px; border-radius: 50%; }
.cs-toast--success .cs-toastIcon { background: color-mix(in srgb, var(--cs-success) 13%, transparent); color: var(--cs-success); }
.cs-toast--error .cs-toastIcon { background: color-mix(in srgb, var(--cs-error) 13%, transparent); color: var(--cs-error); }
.cs-toast--info .cs-toastIcon { background: var(--cs-brand-soft); color: var(--cs-brand); }

.cs-loadingScreen { display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: center; gap: 13px; min-height: 480px; color: var(--cs-muted); }
.cs-spinner { width: 22px; height: 22px; border: 2px solid var(--cs-border); border-top-color: var(--cs-brand); border-radius: 50%; animation: cs-spin .8s linear infinite; }
.cs-loadingTitle { font-size: 13px; font-weight: 650; color: var(--cs-text); }
.cs-loadingText { font-size: 12px; }
.cs-loadError { max-width: 440px; text-align: center; }
.cs-loadError .cs-spin { display: none; }
.cs-debugTrace { display: flex; flex-direction: column; gap: 6px; }
.cs-debugStep { display: flex; gap: 10px; padding: 8px 10px; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface2); }
.cs-debugStepNum { display: grid; place-items: center; width: 19px; height: 19px; flex: 0 0 19px; border-radius: 6px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 10px; font-weight: 700; }
.cs-debugStepTitle { font-size: 12px; font-weight: 680; }
.cs-debugStepText { margin-top: 2px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }
.cs-debugOutput { padding: 11px; border: 1px solid color-mix(in srgb, var(--cs-brand) 16%, var(--cs-border)); border-radius: 11px; background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface2)); color: var(--cs-muted); font-size: 12px; line-height: 1.7; white-space: pre-wrap; }
.cs-srOnly { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.cs-dotDivider { width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .5; }

/* ============================================================
   DESIGN.md v2 \u2014 warm charcoal & bone
   Reference: awesome-design-md / retool, adapted for this workbench.
   ============================================================ */
.cs-shell {
  background-color: var(--cs-bg);
  background-image:
    linear-gradient(rgba(21, 21, 21, .035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(21, 21, 21, .035) 1px, transparent 1px);
  background-size: 64px 64px;
  font-size: 14px;
  line-height: 1.5;
}
.cs-shell button { transition: background .15s ease, color .15s ease, border-color .15s ease, opacity .15s ease; }
.cs-shell .cs-eyebrow, .cs-viewSub, .cs-modalSubtitle, .cs-cardSub, .cs-sectionSub, .cs-fieldHint,
.cs-editorDesc, .cs-roleTagline, .cs-roleDesc, .cs-channelDesc, .cs-modelDesc, .cs-modelNote { display: none !important; }
.cs-shell .cs-smallNote { color: var(--cs-muted); font-size: 12px; line-height: 1.6; }

/* Sidebar: warm charcoal, bone interactions */
.cs-sidebar { flex: 0 0 228px; width: 228px; padding: 26px 18px 18px; border-right: 0; background: var(--cs-ink); color: var(--cs-ink-bone); }
.cs-brand { gap: 10px; min-height: 36px; padding: 0 2px; border-radius: 0; color: var(--cs-ink-bone); }
.cs-brandMark { width: 34px; height: 34px; flex-basis: 34px; border-radius: 50%; background: var(--cs-ink-bone); color: var(--cs-ink); box-shadow: none; }
.cs-brandTitle { color: var(--cs-ink-bone); font-size: 14px; font-weight: 600; letter-spacing: .005em; }
.cs-brandSub { margin-top: 3px; color: var(--cs-ink-muted); font-size: 12px; letter-spacing: .015em; }
.cs-brand:hover .cs-brandTitle { color: var(--cs-ink-bone); }
.cs-newBtn { justify-content: flex-start; min-height: 42px; margin-top: 28px; padding: 10px 15px; border: 0; border-radius: 999px; background: var(--cs-ink-bone); color: var(--cs-ink); font-size: 13.5px; font-weight: 550; box-shadow: none; }
.cs-newBtn::after { margin-left: auto; content: "\u2192"; font-size: 15px; font-weight: 400; }
.cs-newBtn:hover { background: #f7f8f4; box-shadow: none; transform: none; }
.cs-nav { gap: 1px; margin-top: 28px; }
.cs-navItem { min-height: 40px; padding: 9px 10px; border: 1px solid transparent; border-radius: 10px; color: var(--cs-ink-muted); font-weight: 450; }
.cs-navItem:hover { background: rgba(233, 235, 223, .07); color: var(--cs-ink-bone); }
.cs-navItem--active, .cs-navItem--active:hover { border-color: rgba(233, 235, 223, .15); background: rgba(233, 235, 223, .11); color: var(--cs-ink-bone); font-weight: 600; }
.cs-navLabel { font-size: 13.5px; }
.cs-navBadge { background: rgba(233, 235, 223, .12); color: var(--cs-ink-bone); font-weight: 500; }
.cs-navItem:not(.cs-navItem--active) .cs-navBadge { border: 1px solid rgba(233, 235, 223, .16); background: transparent; color: var(--cs-ink-muted); }
.cs-navBadgeUnit { font-size: 10.5px; }
.cs-sidebarFoot { padding: 16px 2px 0; border-top: 1px solid var(--cs-ink-border); }
.cs-localCard { align-items: center; gap: 8px; }
.cs-localDot { width: 6px; height: 6px; margin-top: 0; background: #a6c9b3; box-shadow: none; }
.cs-localTitle { color: var(--cs-ink-bone); font-size: 12px; font-weight: 450; }
.cs-localSub { display: none; }

/* Topbar + canvas */
.cs-topbar { min-height: 54px; padding: 18px 40px 0; }
.cs-crumb { gap: 8px; color: var(--cs-muted); font-size: 12.5px; letter-spacing: .005em; }
.cs-crumbSep { opacity: .45; }
.cs-crumbCurrent { color: var(--cs-text); font-weight: 550; }
.cs-topMeta { gap: 10px; }
.cs-enginePill { gap: 7px; padding: 5px 11px; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-text); font-size: 12px; }
.cs-pulseDot { background: #4f8767; box-shadow: none; }
.cs-refreshBtn { width: 34px; height: 34px; border-radius: 50%; color: var(--cs-text); }
.cs-refreshBtn:hover { border-color: var(--cs-border); background: var(--cs-surface2); }
.cs-scroll { padding: 10px 40px 64px; scrollbar-color: rgba(21, 21, 21, .25) transparent; }
.cs-page { max-width: 1280px; }

/* Type scale: light display, quiet metadata */
.cs-viewHead { align-items: flex-end; gap: 24px; margin-bottom: 30px; }
.cs-viewTitle { color: var(--cs-text); font-size: clamp(36px, 3.5vw, 52px); font-weight: 330; line-height: 1.05; letter-spacing: -.045em; }
.cs-headActions { gap: 8px; }
.cs-sectionHead { margin-bottom: 14px; }
.cs-sectionTitle, .cs-listHead h2 { color: var(--cs-text); font-size: 18px; font-weight: 500; line-height: 1.3; letter-spacing: -.015em; }
.cs-cardHeader { margin-bottom: 16px; }
.cs-cardTitle { color: var(--cs-text); font-size: 19px; font-weight: 500; line-height: 1.3; letter-spacing: -.02em; }
.cs-cardTitleGroup { gap: 0; }
.cs-detailTitle { color: var(--cs-text); font-size: clamp(32px, 3.4vw, 46px); font-weight: 360; line-height: 1.08; letter-spacing: -.04em; }
.cs-detailMeta { gap: 10px 12px; margin-top: 12px; align-items: center; }
.cs-metaText { color: var(--cs-muted); font-size: 12px; }
.cs-engineMeta { color: var(--cs-muted); font-size: 12px; }
.cs-briefBody { margin-top: 14px; max-width: 720px; color: var(--cs-muted); font-size: 14px; line-height: 1.75; }

/* Hairline surfaces, no rounded card language */
.cs-card { padding: 26px; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 48%, transparent); box-shadow: none; }
.cs-card--tinted { border-color: var(--cs-border); background: color-mix(in srgb, var(--cs-surface) 72%, transparent); }
.cs-roleCard, .cs-modelCard, .cs-channelCard, .cs-runCard { border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 42%, transparent); box-shadow: none; }

/* Buttons */
.cs-btn { min-height: 38px; padding: 9px 16px; border: 1px solid var(--cs-border-strong); border-radius: 999px; background: transparent; color: var(--cs-text); font-size: 13px; font-weight: 500; box-shadow: none; }
.cs-btn:hover { border-color: var(--cs-text); background: color-mix(in srgb, var(--cs-text) 6%, transparent); box-shadow: none; transform: none; }
.cs-btn:active { transform: none; }
.cs-btn--primary { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: none; }
.cs-btn--primary:hover { border-color: #0b0b0a; background: #0b0b0a; color: #f7f8f4; box-shadow: none; }
.cs-btn--subtle { border-color: transparent; color: var(--cs-muted); }
.cs-btn--subtle:hover { border-color: transparent; background: color-mix(in srgb, var(--cs-text) 6%, transparent); color: var(--cs-text); }
.cs-btn--danger { border-color: color-mix(in srgb, var(--cs-error) 36%, var(--cs-border)); background: transparent; color: var(--cs-error); }
.cs-btn--sm { min-height: 32px; padding: 7px 12px; border-radius: 999px; font-size: 12.5px; }
.cs-btn--iconOnly { width: 38px; min-height: 38px; padding: 0; }
.cs-btn--bone { border-color: var(--cs-ink-bone); background: var(--cs-ink-bone); color: var(--cs-ink); }
.cs-btn--bone:hover { border-color: #f7f8f4; background: #f7f8f4; color: var(--cs-ink); }
.cs-btn--inkGhost { border-color: var(--cs-ink-border); background: transparent; color: var(--cs-ink-bone); }
.cs-btn--inkGhost:hover { border-color: rgba(233, 235, 223, .42); background: rgba(233, 235, 223, .07); color: var(--cs-ink-bone); }

/* Status is text + a small dot, not a rainbow pill */
.cs-badge { display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--cs-text); font-size: 12px; font-weight: 500; line-height: 1.3; white-space: nowrap; }
.cs-badge::before { width: 5px; height: 5px; flex: 0 0 5px; border-radius: 50%; background: currentColor; content: ""; opacity: .85; }
.cs-badge--neutral { color: var(--cs-muted); }
.cs-badge--info { color: var(--cs-blue); }
.cs-badge--brand { color: var(--cs-text); }
.cs-badge--success { color: var(--cs-success); }
.cs-badge--warning { color: var(--cs-warn); }
.cs-badge--danger { color: var(--cs-error); }
.cs-chip { display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 12px; line-height: 1.4; }
.cs-chip--sm { font-size: 12px; }
.cs-chipIcon { width: 6px; height: 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }

/* Avatars / covers: ink surfaces, data tones become small accents */
.cs-avatar { border: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); font-weight: 500; }
.cs-avatar--role, .cs-avatar--big { border: 1px solid var(--cs-ink-border); border-radius: 50%; background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: inset 0 -3px 0 var(--cs-tone, var(--cs-ink-border)); }
.cs-cover { border-left: 3px solid var(--cs-tone, var(--cs-idle)); border-radius: 2px; background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: none; }
.cs-cover::after { display: none; }
.cs-coverGlyph { color: var(--cs-ink-bone); font-weight: 400; }
.cs-coverLabel { right: 8px; bottom: 7px; color: var(--cs-ink-muted); font-size: 10px; font-weight: 450; letter-spacing: .02em; }
.cs-cover--big { width: 84px; height: 84px; flex-basis: 84px; border-radius: 2px; font-size: 28px; }

/* Overview: one ink focus panel, hairline work queues */
.cs-commandRow { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(280px, .75fr); gap: 26px; align-items: stretch; margin-bottom: 38px; }
.cs-focusCard { position: relative; display: flex; flex-direction: column; min-height: 322px; padding: 30px 32px 0; overflow: hidden; border: 1px solid var(--cs-ink); border-radius: 2px; background-color: var(--cs-ink); background-image: radial-gradient(90% 120% at 92% 0%, rgba(216, 230, 243, .16), transparent 55%); color: var(--cs-ink-bone); }
.cs-focusKicker { display: flex; align-items: center; gap: 8px; color: var(--cs-ink-muted); font-size: 12px; letter-spacing: .02em; }
.cs-liveDot { width: 6px; height: 6px; border-radius: 50%; background: #a6c9b3; }
.cs-focusTitle { display: block; max-width: 760px; margin: 18px 0 0; padding: 0; border: 0; background: transparent; color: var(--cs-ink-bone); font-family: inherit; font-size: clamp(30px, 3.1vw, 44px); font-weight: 360; line-height: 1.12; letter-spacing: -.035em; text-align: left; }
button.cs-focusTitle { cursor: pointer; }
button.cs-focusTitle:hover { color: var(--cs-ink-bone); }
.cs-focusMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 9px; margin-top: 16px; color: var(--cs-ink-muted); font-size: 12.5px; }
.cs-dotSep { width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .55; }
.cs-focusActions { display: flex; flex-wrap: wrap; gap: 9px; margin-top: 24px; }
.cs-focusStats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: auto -32px 0; border-top: 1px solid var(--cs-ink-border); }
.cs-focusStat { display: flex; flex-direction: column-reverse; gap: 4px; min-width: 0; padding: 16px 18px 18px 20px; }
.cs-focusStat:first-child { padding-left: 32px; }
.cs-focusStat:last-child { padding-right: 32px; }
.cs-focusStat + .cs-focusStat { border-left: 1px solid var(--cs-ink-border); }
.cs-focusStat span { color: var(--cs-ink-muted); font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cs-focusStat strong { color: var(--cs-ink-bone); font-size: 32px; font-weight: 350; line-height: 1.05; letter-spacing: -.04em; }
.cs-nextPanel { display: flex; flex-direction: column; min-width: 0; padding-top: 2px; border-top: 1px solid var(--cs-text); }
.cs-overMicro { margin: 14px 0 0; color: var(--cs-muted); font-size: 12px; letter-spacing: .02em; }
.cs-nextList { display: flex; flex-direction: column; margin-top: 10px; }
.cs-nextRow { display: flex; align-items: center; gap: 13px; width: 100%; padding: 15px 0; border: 0; border-top: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; }
.cs-nextRow:first-child { border-top: 0; padding-top: 4px; }
.cs-nextRow:hover .cs-nextTitle { text-decoration: underline; text-underline-offset: 3px; }
.cs-nextNum { flex: 0 0 20px; color: var(--cs-muted); font-size: 11.5px; letter-spacing: .08em; }
.cs-nextBody { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
.cs-nextTitle { color: var(--cs-text); font-size: 15px; font-weight: 480; line-height: 1.4; }
.cs-nextSub { color: var(--cs-muted); font-size: 12px; }
.cs-nextRow > svg { color: var(--cs-muted); }
.cs-nextEmpty { padding: 18px 0; color: var(--cs-muted); font-size: 13px; }
.cs-overviewColumns { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(300px, .8fr); gap: 44px; align-items: start; }
.cs-overviewSection, .cs-overviewSide { min-width: 0; }
.cs-listHead { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; padding-bottom: 13px; border-bottom: 1px solid var(--cs-text); }
.cs-countMeta { color: var(--cs-muted); font-size: 12px; }
.cs-linkBtn { display: inline-flex; align-items: center; gap: 5px; padding: 0; border: 0; background: transparent; color: var(--cs-text); font-size: 12px; font-weight: 500; }
.cs-linkBtn:hover { text-decoration: underline; text-underline-offset: 3px; }
.cs-linkBtn:disabled { opacity: .4; }
.cs-overviewSection .cs-pipelineList { gap: 0; }
.cs-overviewSection .cs-projRow { gap: 16px; padding: 17px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
.cs-overviewSection .cs-projRow:hover { border-color: var(--cs-border); background: transparent; transform: none; }
.cs-overviewSection .cs-projRow:hover .cs-projTitle { text-decoration: underline; text-underline-offset: 3px; }
.cs-overviewSide .cs-listHead { margin-bottom: 4px; }
.cs-activityList { display: flex; flex-direction: column; }
.cs-activity--v2 { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; width: 100%; padding: 13px 0; border: 0; border-bottom: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; }
.cs-activity--v2:hover .cs-activityText { text-decoration: underline; text-underline-offset: 3px; }
.cs-activity--v2 .cs-activityTime { color: var(--cs-muted); font-size: 11.5px; }
.cs-activity--v2 .cs-activityText { display: -webkit-box; overflow: hidden; color: var(--cs-text); font-size: 13px; line-height: 1.55; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.cs-overEmpty { padding: 22px 0; color: var(--cs-muted); font-size: 13px; }
.cs-empty--inline { min-height: 170px; align-items: flex-start; padding: 28px 0; border: 0; background: transparent; text-align: left; }

/* Content list: editorial rows, no card repetition */
.cs-filterBar { align-items: center; gap: 22px; margin: 8px 0 24px; }
.cs-searchBox { flex-basis: 260px; max-width: 320px; }
.cs-searchIcon { left: 2px; color: var(--cs-muted); }
.cs-searchInput { height: 40px; padding: 8px 10px 8px 28px; border: 0; border-bottom: 1px solid var(--cs-border-strong); border-radius: 0; background: transparent; color: var(--cs-text); font-size: 13px; }
.cs-searchInput:focus { border-color: var(--cs-text); box-shadow: none; }
.cs-filterPills { gap: 4px; }
.cs-filterPill { gap: 6px; padding: 7px 12px; border: 1px solid transparent; border-radius: 999px; color: var(--cs-muted); font-size: 12.5px; font-weight: 450; }
.cs-filterPill:hover { background: rgba(21, 21, 21, .05); color: var(--cs-text); }
.cs-filterPill--active, .cs-filterPill--active:hover { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); font-weight: 500; }
.cs-filterCount { font-size: 11.5px; opacity: .65; }
.cs-projectList { gap: 0; border-top: 1px solid var(--cs-text); }
.cs-projectRow { gap: 22px; padding: 22px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; box-shadow: none; }
.cs-projectRow:hover { border-color: var(--cs-border); background: transparent; box-shadow: none; transform: none; }
.cs-projectRow:hover .cs-projectRowTitle { text-decoration: underline; text-underline-offset: 4px; }
.cs-projRow { gap: 14px; padding: 15px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
.cs-projRow:hover { border-color: var(--cs-border); background: transparent; box-shadow: none; transform: none; }
.cs-projTitle { font-size: 14px; font-weight: 500; }
.cs-projDesc { margin-top: 4px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.55; }
.cs-projMeta { gap: 8px 12px; margin-top: 8px; color: var(--cs-muted); font-size: 12px; }
.cs-projArrow { color: var(--cs-muted); opacity: .5; }
.cs-projectRowTitle { margin-top: 8px; font-size: 21px; font-weight: 450; line-height: 1.32; letter-spacing: -.02em; }
.cs-projectRowDesc { max-width: 780px; margin-top: 5px; color: var(--cs-muted); font-size: 13px; line-height: 1.65; }
.cs-projectRowMeta { gap: 10px 13px; margin-top: 10px; color: var(--cs-muted); font-size: 12px; }
.cs-projectRowSide { color: var(--cs-muted); font-size: 12px; }
.cs-cover--big { border-left-width: 3px; }

/* Roles: roster grid as hairline columns */
.cs-roleGrid { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 0 34px; }
.cs-roleCard { padding: 20px 0 22px; border: 0; border-top: 1px solid var(--cs-text); border-radius: 0; background: transparent; }
.cs-roleHead { gap: 13px; align-items: center; }
.cs-roleName { margin-top: 0; font-size: 18px; font-weight: 500; letter-spacing: -.015em; }
.cs-roleMeta { gap: 7px 13px; margin-top: 15px; }
.cs-roleMeta .cs-chip { color: var(--cs-muted); font-size: 12px; }
.cs-roleFooter { justify-content: flex-end; margin-top: auto; padding-top: 18px; }
.cs-roleRevision { display: none; }

/* Skills: quiet list, dark inspector-like editor */
.cs-skillLayout { grid-template-columns: 268px minmax(0, 1fr); gap: 28px; }
.cs-skillList { gap: 0; padding: 0; border: 0; border-top: 1px solid var(--cs-text); border-radius: 0; background: transparent; box-shadow: none; }
.cs-skillItem { gap: 12px; padding: 14px 4px; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
.cs-skillItem:hover { background: transparent; }
.cs-skillItem--active, .cs-skillItem--active:hover { padding-left: 12px; border-bottom-color: var(--cs-text); background: transparent; box-shadow: inset 3px 0 0 var(--cs-ink); }
.cs-skillIcon { width: 34px; height: 34px; flex-basis: 34px; border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-text); }
.cs-skillItem--active .cs-skillIcon { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); }
.cs-skillName { font-size: 14px; font-weight: 500; }
.cs-skillMeta { margin-top: 3px; color: var(--cs-muted); font-size: 12px; }
.cs-editorHeader { align-items: flex-start; gap: 18px; }
.cs-editorTitle { font-size: 28px; font-weight: 420; line-height: 1.2; letter-spacing: -.03em; }
.cs-editorMeta { gap: 12px; margin-top: 12px; flex-wrap: wrap; }
.cs-editorActions { gap: 7px; flex-wrap: wrap; justify-content: flex-end; }
.cs-textarea.cs-textarea--code { min-height: 360px; padding: 18px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); color: var(--cs-text); font-size: 13px; line-height: 1.8; }
.cs-skillFooter { gap: 20px; align-items: flex-start; margin-top: 14px; }
.cs-skillFooter .cs-fieldHint { display: block !important; max-width: 480px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-diffStat { white-space: nowrap; }

/* Inputs become squared and quiet */
.cs-input, .cs-textarea, .cs-select { border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); color: var(--cs-text); font-size: 13px; }
.cs-input { height: 40px; }
.cs-input:focus, .cs-textarea:focus, .cs-select:focus { border-color: var(--cs-text); box-shadow: none; outline: none; }
.cs-field { gap: 7px; margin-bottom: 16px; }
.cs-fieldLabel { color: var(--cs-text); font-size: 12px; font-weight: 500; letter-spacing: .01em; }
.cs-select { width: 100%; height: 40px; padding: 7px 11px; }
.cs-choice { min-width: 148px; padding: 11px 12px; border: 1px solid var(--cs-border); border-radius: 2px; background: transparent; }
.cs-choice:hover { border-color: var(--cs-border-strong); }
.cs-choice--active { border-color: var(--cs-text); background: transparent; box-shadow: inset 0 -2px 0 var(--cs-text); }
.cs-choiceLabel { font-size: 13px; font-weight: 500; }
.cs-choiceDesc { margin-top: 3px; color: var(--cs-muted); font-size: 12px; }
.cs-choice input { accent-color: var(--cs-text); }

/* Detail: stages, master, channels, right rail */
.cs-backBtn { width: 36px; height: 36px; border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-text); }
.cs-backBtn:hover { border-color: var(--cs-text); background: transparent; }
.cs-detailHead { align-items: flex-start; gap: 20px; margin-bottom: 18px; }
.cs-stages { margin: 14px 0 28px; }
.cs-stageDot { width: 22px; height: 22px; border: 1px solid var(--cs-border); background: transparent; color: var(--cs-muted); font-size: 11px; font-weight: 500; }
.cs-stage--done .cs-stageDot { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); }
.cs-stage--active .cs-stageDot { border-color: var(--cs-ink); background: transparent; color: var(--cs-text); font-weight: 600; }
.cs-stage--error .cs-stageDot { border-color: var(--cs-error); background: transparent; color: var(--cs-error); }
.cs-stageLabel { color: var(--cs-text); font-size: 12px; font-weight: 450; }
.cs-stage--waiting .cs-stageLabel { color: var(--cs-muted); }
.cs-stageLine { background: var(--cs-border); }
.cs-stageLine--done { background: var(--cs-ink); }
.cs-detailGrid { grid-template-columns: minmax(0, 1.55fr) minmax(310px, .7fr); gap: 28px; }
.cs-detailGrid > .cs-card { padding: 26px 28px; }
.cs-masterHead { margin-bottom: 18px; }
.cs-masterThesis { gap: 15px; padding: 10px 0 10px 18px; border: 0; border-left: 2px solid var(--cs-ink); border-radius: 0; background: transparent; }
.cs-masterThesisText { color: var(--cs-text); font-size: 16px; font-weight: 500; line-height: 1.65; }
.cs-quoteBar { display: none; }
.cs-masterBody { max-width: 68ch; margin-top: 22px; color: var(--cs-text); font-size: 15px; line-height: 1.95; }
.cs-channelTabs { gap: 24px; margin-top: 4px; border-bottom: 1px solid var(--cs-border); }
.cs-channelTab { gap: 7px; padding: 0 0 11px; border: 0; border-bottom: 2px solid transparent; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 13px; }
.cs-channelTab:hover { background: transparent; color: var(--cs-text); }
.cs-channelTab--active, .cs-channelTab--active:hover { border-bottom-color: var(--cs-text); background: transparent; color: var(--cs-text); font-weight: 550; }
.cs-channelDot { width: 6px; height: 6px; background: var(--cs-tone, var(--cs-muted)); }
.cs-staleTag { margin-left: 2px; padding: 1px 7px; border-radius: 999px; background: var(--cs-sky); color: #26465c; font-size: 10.5px; font-weight: 500; }
.cs-variantHead { align-items: flex-start; gap: 16px; margin-top: 20px; }
.cs-variantTitle { font-size: 21px; font-weight: 480; line-height: 1.4; letter-spacing: -.015em; }
.cs-variantActions { display: flex; flex-wrap: wrap; gap: 7px; justify-content: flex-end; }
.cs-variantBody { margin-top: 12px; color: var(--cs-text); font-size: 14px; line-height: 1.9; }
.cs-hashtags { gap: 10px; margin-top: 14px; color: var(--cs-blue); font-size: 12.5px; }
.cs-hashtag { padding: 0; border: 0; background: transparent; color: var(--cs-blue); font-size: 12.5px; }
.cs-sideColumn { gap: 16px; }
.cs-sideColumn .cs-card { padding: 22px; }
.cs-reviewTop { gap: 14px; align-items: center; }
.cs-scoreRing { width: 62px; height: 62px; background: conic-gradient(var(--cs-tone) var(--cs-score), var(--cs-border) 0); }
.cs-scoreInner { width: 54px; height: 54px; border: 0; background: var(--cs-bg); }
.cs-scoreValue { font-size: 19px; font-weight: 500; }
.cs-scoreLabel { font-size: 9px; }
.cs-reviewSummary { font-size: 15px; font-weight: 500; }
.cs-issue { border-radius: 2px; background: transparent; }
.cs-issueHead { font-weight: 500; letter-spacing: .01em; }
.cs-issueMsg { font-size: 13px; line-height: 1.6; }
.cs-issueSuggestion { font-size: 12px; line-height: 1.6; }
.cs-emptyIssues { padding: 2px 0 2px 13px; border: 0; border-left: 2px solid var(--cs-success); border-radius: 0; background: transparent; }
.cs-emptyIssues .cs-issueCheck { width: 21px; height: 21px; border: 1px solid color-mix(in srgb, var(--cs-success) 44%, var(--cs-border)); border-radius: 50%; background: transparent; color: var(--cs-success); }
.cs-approvalBox { margin-top: 16px; padding: 14px 0 0; border: 0; border-top: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
.cs-approvalBy { font-size: 12.5px; font-weight: 500; }
.cs-approvalNote { margin-top: 5px; font-size: 12px; line-height: 1.6; }
.cs-exportBox { margin-top: 14px; padding: 14px 0 0; border: 0; border-top: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
.cs-exportName { font-size: 13px; font-weight: 500; }
.cs-exportMeta { margin-top: 5px; font-size: 12px; line-height: 1.55; }
.cs-publishHint { margin-top: 8px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-publishList { display: grid; gap: 0; margin-top: 12px; border-top: 1px solid var(--cs-border); }
.cs-shell a.cs-publishFile { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 42px; padding: 9px 0; border-bottom: 1px solid var(--cs-border); color: var(--cs-text); }
.cs-shell a.cs-publishFile:hover { text-decoration: underline; text-underline-offset: 3px; }
.cs-publishFileMain { display: inline-flex; align-items: center; gap: 7px; min-width: 0; font-size: 13px; font-weight: 550; }
.cs-publishFileMeta { flex: none; color: var(--cs-muted); font-size: 11px; font-weight: 400; }
.cs-shell a.cs-publishFile--manifest .cs-publishFileMain { color: var(--cs-muted); font-weight: 450; }
.cs-shell a.cs-publishFile--manifest:hover .cs-publishFileMain { color: var(--cs-text); }
.cs-audit { margin-top: 12px; color: var(--cs-muted); font-size: 11.5px; }
.cs-audit > summary { cursor: pointer; width: fit-content; }
.cs-audit > summary:hover { color: var(--cs-text); }
.cs-auditBody { display: grid; gap: 4px; margin-top: 6px; line-height: 1.55; overflow-wrap: anywhere; }
.cs-shell a.cs-auditLink { color: var(--cs-text); text-decoration: underline; text-underline-offset: 2px; width: fit-content; }
.cs-sourceList { gap: 0; margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
.cs-sourceTitle { margin-bottom: 2px; color: var(--cs-muted); font-size: 12px; font-weight: 500; letter-spacing: .01em; }
.cs-sourceCard { gap: 10px; padding: 12px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
.cs-sourceCard:last-child { border-bottom: 0; }
.cs-sourceIcon { width: 24px; height: 24px; flex-basis: 24px; border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-muted); }
.cs-sourceName { font-size: 13px; font-weight: 500; }
.cs-sourceNote { margin-top: 3px; font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
.cs-sourceUrl { color: var(--cs-blue); text-decoration: underline; text-underline-offset: 2px; }
.cs-confirmLabel { color: var(--cs-muted); font-size: 11.5px; letter-spacing: .03em; }
.cs-confirmTitle { font-size: 18px; font-weight: 500; letter-spacing: -.01em; }
.cs-confirmText { color: var(--cs-muted); font-size: 13px; line-height: 1.65; }
.cs-confirmActions { gap: 8px; margin-top: 16px; }

/* Flows: editable list + dark inspector */
.cs-flowWorkbench { margin-bottom: 36px; }
.cs-flowBar { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 0 18px; border-bottom: 1px solid var(--cs-text); }
.cs-flowPicker { display: flex; align-items: center; gap: 11px; color: var(--cs-muted); font-size: 12px; }
.cs-flowSelect { width: auto; height: 34px; padding: 3px 24px 3px 0; border: 0; border-radius: 0; background: transparent; color: var(--cs-text); font-size: 17px; font-weight: 480; letter-spacing: -.01em; }
.cs-flowVersion { color: var(--cs-muted); font-size: 12px; }
.cs-flowGrid { display: grid; grid-template-columns: minmax(0, 1fr) 430px; gap: 34px; align-items: start; }
.cs-flowStepsColumn { min-width: 0; padding-top: 18px; }
.cs-flowNameField .cs-input { height: 44px; padding: 6px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; color: var(--cs-text); font-size: 19px; font-weight: 430; letter-spacing: -.02em; }
.cs-flowSteps { display: flex; flex-direction: column; margin-top: 10px; }
.cs-flowStep { display: flex; align-items: center; gap: 15px; width: 100%; padding: 16px 4px; border: 0; border-top: 1px solid var(--cs-border); border-radius: 0; background: transparent; color: var(--cs-text); text-align: left; }
.cs-flowStep:last-child { border-bottom: 1px solid var(--cs-border); }
.cs-flowStep:hover { background: rgba(21, 21, 21, .04); }
.cs-flowStep--active, .cs-flowStep--active:hover { padding-right: 14px; padding-left: 14px; border-color: var(--cs-ink); border-radius: 2px; background: var(--cs-ink); color: var(--cs-ink-bone); }
.cs-flowStepNum { flex: 0 0 26px; color: var(--cs-muted); font-size: 11.5px; letter-spacing: .07em; }
.cs-flowStep--active .cs-flowStepNum { color: var(--cs-ink-muted); }
.cs-flowStepBody { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
.cs-flowStepTitle { font-size: 16px; font-weight: 480; line-height: 1.4; letter-spacing: -.01em; }
.cs-flowStepRole { color: var(--cs-muted); font-size: 12px; }
.cs-flowStep--active .cs-flowStepRole { color: var(--cs-ink-muted); }
.cs-flowStep > svg { color: var(--cs-muted); }
.cs-flowStep--active > svg { color: var(--cs-ink-muted); }
.cs-flowInspector { position: sticky; top: 4px; padding: 26px; border: 1px solid var(--cs-ink); border-radius: 2px; background: var(--cs-ink-surface); color: var(--cs-ink-bone); --cs-text: var(--cs-ink-bone); --cs-muted: var(--cs-ink-muted); --cs-border: var(--cs-ink-border); --cs-border-strong: #68685f; --cs-surface: var(--cs-ink-surface); --cs-surface2: var(--cs-ink); --cs-brand: var(--cs-ink-bone); --cs-on-brand: var(--cs-ink); --cs-brand-soft: rgba(233, 235, 223, .1); }
.cs-flowInspectorHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
.cs-flowStepIndex { margin-bottom: 9px; color: var(--cs-muted); font-size: 11px; letter-spacing: .14em; }
.cs-flowInspectorTitle { margin: 0; color: var(--cs-text); font-size: 26px; font-weight: 380; line-height: 1.2; letter-spacing: -.03em; }
.cs-stepMoves { display: flex; gap: 6px; }
.cs-iconButton { display: inline-grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-text); font-size: 14px; }
.cs-iconButton:hover:not(:disabled) { border-color: var(--cs-text); background: rgba(233, 235, 223, .08); }
.cs-iconButton:disabled { opacity: .3; cursor: not-allowed; }
.cs-flowInspector .cs-input, .cs-flowInspector .cs-textarea, .cs-flowInspector .cs-select { border-color: var(--cs-border); border-radius: 2px; background: var(--cs-surface2); color: var(--cs-text); }
.cs-flowInspector .cs-input:focus, .cs-flowInspector .cs-textarea:focus, .cs-flowInspector .cs-select:focus { border-color: var(--cs-ink-bone); }
.cs-flowInstruction { min-height: 156px; font-size: 13px; line-height: 1.75; resize: vertical; }
.cs-flowScope { margin-top: 4px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-flowExecution { display: grid; gap: 8px; margin-bottom: 14px; padding: 13px 15px; border: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface2) 55%, transparent); }
.cs-flowExecution .cs-chipRow { gap: 6px; }
.cs-flowExecution .cs-chip { padding: 2px 7px; border: 1px solid var(--cs-border); border-radius: 999px; color: var(--cs-text); font-size: 11px; }
.cs-runsHead { margin-top: 2px; }
.cs-runsList { gap: 0; }
.cs-runCard { padding: 20px 0 18px; border: 0; border-top: 1px solid var(--cs-border); border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
.cs-runCard + .cs-runCard { border-top: 0; }
.cs-runTitle { font-size: 15px; font-weight: 500; }
.cs-runMeta { gap: 7px 10px; margin-top: 6px; color: var(--cs-muted); font-size: 12px; }
.cs-runSteps { gap: 8px 17px; margin-top: 14px; }
.cs-runStep { gap: 6px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 12px; }
.cs-runStepDot { width: 5px; height: 5px; }
.cs-runStep--done { border: 0; background: transparent; color: var(--cs-text); }
.cs-runStep--done .cs-runStepDot { background: #4f8767; }
.cs-runStep--active { border: 0; background: transparent; color: var(--cs-text); font-weight: 550; }
.cs-runStep--active .cs-runStepDot { background: var(--cs-text); }
.cs-runStep--error { border: 0; background: transparent; color: var(--cs-error); }
.cs-runDetail { margin-top: 12px; padding: 0; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 12px; }
.cs-runFoot { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--cs-border); }

/* Models & channels */
.cs-sectionLabel { padding-bottom: 12px; margin-bottom: 0; border-bottom: 1px solid var(--cs-text); color: var(--cs-text); font-size: 18px; font-weight: 500; letter-spacing: -.015em; }
.cs-engineGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; margin-top: 18px; }
.cs-engineGrid--single { grid-template-columns: minmax(0, 680px); }
.cs-engineCard { display: flex; flex-direction: column; min-height: 156px; padding: 22px 24px; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 55%, transparent); }
.cs-engineCard--active { border-color: var(--cs-ink); box-shadow: inset 0 3px 0 var(--cs-ink); }
.cs-engineHead { display: flex; align-items: center; gap: 10px; }
.cs-engineMark { display: grid; place-items: center; width: 30px; height: 30px; border: 1px solid var(--cs-border); border-radius: 50%; color: var(--cs-text); }
.cs-engineName { color: var(--cs-text); font-size: 18px; font-weight: 480; letter-spacing: -.015em; }
.cs-engineCurrent { margin-left: auto; color: var(--cs-muted); font-size: 11.5px; letter-spacing: .04em; }
.cs-engineMeta { margin-top: 18px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.5; overflow-wrap: anywhere; }
.cs-engineActions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 18px; }
.cs-executionCard { display: flex; flex-direction: column; gap: 16px; margin-top: 18px; padding: 22px 24px; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 55%, transparent); }
.cs-executionHead { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.cs-executionIdentity { flex: 1 1 260px; min-width: 0; }
.cs-executionHead > .cs-badge { margin-left: auto; }
.cs-executionName { color: var(--cs-text); font-size: 18px; font-weight: 500; letter-spacing: -.015em; }
.cs-executionMeta { margin-top: 5px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.55; }
.cs-executionTarget { display: flex; flex-direction: column; gap: 9px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
.cs-executionTargetHead { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.cs-executionTargetHead > .cs-badge { margin-left: auto; }
.cs-executionTargetName { color: var(--cs-text); font-size: 13px; font-weight: 500; }
.cs-executionAgents { display: flex; flex-wrap: wrap; gap: 7px; }
.cs-mediaGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 26px; margin-top: 0; }
.cs-mediaCard { display: flex; flex-direction: column; min-width: 0; padding: 20px 0 18px; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
.cs-mediaTop { display: flex; align-items: center; gap: 8px; }
.cs-mediaIcon { display: grid; place-items: center; width: 28px; height: 28px; border: 1px solid var(--cs-border); border-radius: 50%; color: var(--cs-text); }
.cs-mediaType { color: var(--cs-muted); font-size: 12px; }
.cs-mediaTop .cs-badge { margin-left: auto; }
.cs-mediaName { margin-top: 14px; color: var(--cs-text); font-size: 17px; font-weight: 500; letter-spacing: -.015em; }
.cs-mediaFacts { display: flex; flex-direction: column; gap: 4px; margin: 10px 0 0; }
.cs-mediaFacts > div { display: flex; gap: 10px; min-width: 0; }
.cs-mediaFacts dt { flex: 0 0 32px; color: var(--cs-muted); font-size: 12px; }
.cs-mediaFacts dd { min-width: 0; margin: 0; overflow: hidden; color: var(--cs-text); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.cs-mediaFoot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: auto; padding-top: 14px; color: var(--cs-muted); font-size: 11.5px; }
.cs-channelGrid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 26px; }
.cs-channelCard { display: flex; flex-direction: column; min-width: 0; padding: 20px 0 18px; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
.cs-channelTop { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
.cs-channelRuleDot { width: 7px; height: 7px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }
.cs-channelName { margin: 0; color: var(--cs-text); font-size: 16px; font-weight: 500; letter-spacing: -.01em; }
.cs-channelFormat { margin-left: auto; color: var(--cs-muted); font-size: 12px; }
.cs-channelLimits { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 13px; color: var(--cs-text); font-size: 12px; }
.cs-ruleList { gap: 6px; margin-top: 13px; }
.cs-ruleItem { color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
.cs-inlineLoading { display: flex; align-items: center; gap: 10px; padding: 24px 0; color: var(--cs-muted); font-size: 13px; }
.cs-capSection { margin-top: 34px; }
.cs-capSection .cs-listHead { padding-bottom: 12px; }
.cs-mediaGrid, .cs-channelGrid { margin-top: 2px; }

/* Modal: an ink sheet with bone controls */
.cs-modalBackdrop { background: rgba(12, 12, 11, .52); backdrop-filter: blur(5px); }
.cs-modal { --cs-bg: #1c1c1b; --cs-overlay: #1c1c1b; --cs-surface: #242424; --cs-surface2: #151515; --cs-text: #e9ebdf; --cs-muted: #a9aaa1; --cs-border: #3f3f3d; --cs-border-strong: #66665f; --cs-brand: #e9ebdf; --cs-on-brand: #151515; --cs-brand-soft: rgba(233, 235, 223, .08); --cs-brand-soft-strong: rgba(233, 235, 223, .15); --cs-success: #a6c9b3; --cs-warn: #d7aa6e; --cs-error: #e69d8f; --cs-idle: #8e8e84; color-scheme: dark; width: min(560px, 100%); max-height: min(86vh, 860px); border: 1px solid var(--cs-border); border-radius: 4px; background: var(--cs-overlay); color: var(--cs-text); box-shadow: 0 32px 100px rgba(0, 0, 0, .42); }
.cs-modal--wide { width: min(720px, 100%); }
.cs-modalHead { align-items: flex-start; padding: 26px 28px 0; }
.cs-modalTitle { color: var(--cs-text); font-size: 24px; font-weight: 380; line-height: 1.25; letter-spacing: -.03em; }
.cs-modalClose { width: 34px; height: 34px; border: 0; border-radius: 50%; background: transparent; color: var(--cs-muted); }
.cs-modalClose:hover { background: rgba(233, 235, 223, .08); color: var(--cs-text); }
.cs-modalBody { padding: 22px 28px 8px; }
.cs-modalFoot { gap: 9px; padding: 18px 28px 26px; }
.cs-modal .cs-btn { border-color: var(--cs-border-strong); color: var(--cs-text); }
.cs-modal .cs-btn:hover { border-color: var(--cs-text); background: rgba(233, 235, 223, .08); color: var(--cs-text); }
.cs-modal .cs-btn--primary { border-color: var(--cs-ink-bone); background: var(--cs-ink-bone); color: var(--cs-ink); }
.cs-modal .cs-btn--primary:hover { border-color: #f7f8f4; background: #f7f8f4; color: var(--cs-ink); }
.cs-modal .cs-input, .cs-modal .cs-textarea, .cs-modal .cs-select { border-color: var(--cs-border); border-radius: 2px; background: var(--cs-surface2); color: var(--cs-text); }
.cs-modal .cs-input::placeholder, .cs-modal .cs-textarea::placeholder { color: rgba(233, 235, 223, .34); }
.cs-modal .cs-input:focus, .cs-modal .cs-textarea:focus, .cs-modal .cs-select:focus { border-color: var(--cs-ink-bone); box-shadow: none; }
.cs-modal .cs-fieldLabel { color: var(--cs-text); }
.cs-modal .cs-choice { border-color: var(--cs-border); background: transparent; }
.cs-modal .cs-choice--active { border-color: var(--cs-ink-bone); box-shadow: inset 0 -2px 0 var(--cs-ink-bone); background: rgba(233, 235, 223, .04); }
.cs-modal .cs-choiceDesc { color: var(--cs-muted); }
.cs-modal .cs-modalText { color: var(--cs-muted); font-size: 13px; }
.cs-modal .cs-modalNotice { display: flex; flex-direction: column; gap: 5px; padding: 18px 0; }
.cs-modalNoticeTitle { color: var(--cs-text); font-size: 18px; font-weight: 430; letter-spacing: -.015em; }
.cs-modalNoticeText { color: var(--cs-muted); font-size: 13px; line-height: 1.65; }
.cs-modal .cs-flowScope { color: var(--cs-muted); font-size: 12px; }
.cs-modal .cs-debugStep { border-color: var(--cs-border); border-radius: 2px; background: var(--cs-surface2); }
.cs-modal .cs-debugStepNum { background: rgba(233, 235, 223, .08); color: var(--cs-text); font-weight: 500; }
.cs-modal .cs-debugOutput { border-color: var(--cs-border); border-radius: 2px; background: var(--cs-surface2); color: var(--cs-text); font-size: 12.5px; }
.cs-modal .cs-empty { color: var(--cs-text); }
.cs-modal .cs-emptyTitle { color: var(--cs-text); font-weight: 450; }
.cs-modal .cs-emptyText, .cs-modal .cs-smallNote { color: var(--cs-muted); }
.cs-modal .cs-issue { border-color: var(--cs-border); }

/* Toast */
.cs-toast { padding: 10px 16px; border: 1px solid var(--cs-ink-border); border-radius: 999px; background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: 0 12px 32px rgba(0, 0, 0, .18); font-size: 13px; }
.cs-toast--error { border-color: var(--cs-error); color: #f2c6bd; }
.cs-toastIcon { color: currentColor; }
.cs-loadingTitle { color: var(--cs-text); font-size: 15px; font-weight: 500; }
.cs-loadingText { color: var(--cs-muted); font-size: 12.5px; }
.cs-spinner { border-color: rgba(21, 21, 21, .2); border-top-color: var(--cs-text); }
.cs-modal .cs-spinner { border-color: rgba(233, 235, 223, .24); border-top-color: var(--cs-text); }
.cs-debugTrace { gap: 5px; }
.cs-debugStep { border-radius: 2px; }
.cs-emptyTitle { font-size: 18px; font-weight: 450; letter-spacing: -.01em; }
.cs-emptyText { color: var(--cs-muted); font-size: 13px; }
.cs-emptyIcon { border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-text); }

@keyframes cs-spin { to { transform: rotate(360deg); } }
@keyframes cs-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes cs-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes cs-rise-centered { from { opacity: 0; transform: translate(-50%, 8px); } to { opacity: 1; transform: translate(-50%, 0); } }
.cs-toast { animation-name: cs-rise-centered; }

@media (max-width: 1120px) {
  .cs-dashboardGrid, .cs-detailGrid, .cs-gridTwo { grid-template-columns: minmax(0, 1fr); }
  .cs-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-capGrid, .cs-channelGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-skillLayout { grid-template-columns: 242px minmax(0, 1fr); }
}
@media (max-width: 860px) {
  .cs-shell { flex-direction: column; height: auto; min-height: 100%; overflow: visible; }
  .cs-sidebar { flex: none; width: 100%; height: auto; padding: 11px 15px; overflow-x: auto; border-right: 0; border-bottom: 1px solid var(--cs-border); flex-direction: row; align-items: center; gap: 9px; }
  .cs-brandText, .cs-sidebarFoot { display: none; }
  .cs-brand { flex: 0 0 auto; padding: 0; }
  .cs-newBtn { flex: 0 0 auto; width: auto; margin-top: 0; padding: 8px 10px; font-size: 12px; }
  .cs-nav { flex: 1 1 auto; flex-direction: row; margin-top: 0; min-width: 0; overflow-x: auto; }
  .cs-navItem { flex: 0 0 auto; min-height: 36px; padding: 8px 9px; }
  .cs-navLabel { font-size: 12px; }
  .cs-navBadge { display: none; }
  .cs-main { height: auto; min-height: 0; }
  .cs-scroll { overflow: visible; padding: 8px 17px 36px; }
  .cs-topbar { min-height: 42px; padding: 12px 17px 0; }
  .cs-topMeta .cs-enginePill { display: none; }
  .cs-hero { padding: 24px; flex-direction: column; align-items: flex-start; }
  .cs-heroPanel { flex: none; width: 100%; }
  .cs-viewHead { align-items: flex-start; flex-direction: column; margin-bottom: 17px; }
  .cs-viewTitle { font-size: 25px; }
  .cs-skillLayout { grid-template-columns: minmax(0, 1fr); }
  .cs-skillList { flex-direction: row; overflow-x: auto; align-items: stretch; }
  .cs-skillItem { flex: 0 0 200px; }
}
@media (max-width: 620px) {
  .cs-metrics, .cs-capGrid, .cs-channelGrid, .cs-formGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-metrics { gap: 9px; }
  .cs-hero { border-radius: 20px; padding: 21px; min-height: 0; }
  .cs-heroTitle { font-size: 30px; }
  .cs-card { padding: 16px; border-radius: 17px; }
  .cs-projectRow { align-items: flex-start; gap: 11px; padding: 12px; }
  .cs-cover--big { width: 58px; height: 58px; flex-basis: 58px; font-size: 23px; }
  .cs-projectRowSide { display: none; }
  .cs-detailTitle { font-size: 23px; }
  .cs-modalBackdrop { padding: 12px; align-items: flex-end; }
  .cs-modal { max-height: 92vh; border-radius: 19px; }
  .cs-modalHead { padding: 18px 17px 0; }
  .cs-modalBody { padding: 15px 17px 4px; }
  .cs-modalFoot { padding: 14px 17px 18px; }
  .cs-stage { min-width: 83px; }
  .cs-flowStage { min-width: 114px; }
}
/* DESIGN.md v2 responsive \u2014 grids and dark work surfaces */
@media (max-width: 1120px) {
  .cs-commandRow, .cs-overviewColumns, .cs-flowGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-focusCard { min-height: 0; }
  .cs-flowInspector { position: static; }
  .cs-mediaGrid, .cs-channelGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-roleGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 860px) {
  .cs-sidebar { padding: 12px 15px; background: var(--cs-ink); }
  .cs-newBtn::after { display: none; }
  .cs-scroll { padding: 10px 18px 44px; }
  .cs-topbar { padding: 14px 18px 0; }
  .cs-viewTitle { font-size: 30px; }
  .cs-engineGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-mediaGrid, .cs-channelGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-roleGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-focusCard { padding: 24px 24px 0; }
  .cs-focusStats { margin-right: -24px; margin-left: -24px; }
  .cs-focusStat:first-child { padding-left: 24px; }
  .cs-focusStat:last-child { padding-right: 24px; }
  .cs-variantHead { flex-direction: column; }
  .cs-variantActions { justify-content: flex-start; }
  .cs-editorHeader { flex-direction: column; }
  .cs-editorActions { justify-content: flex-start; }
}
@media (max-width: 620px) {
  .cs-focusCard { padding: 22px 20px 0; }
  .cs-focusStats { grid-template-columns: repeat(2, minmax(0, 1fr)); margin: 22px -20px 0; }
  .cs-focusStat, .cs-focusStat:first-child, .cs-focusStat:last-child { padding: 13px 16px; }
  .cs-focusStat:nth-child(odd) { border-left: 0; }
  .cs-focusStat:nth-child(even) { border-left: 1px solid var(--cs-ink-border); }
  .cs-focusStat:nth-child(n+3) { border-top: 1px solid var(--cs-ink-border); }
  .cs-mediaGrid, .cs-channelGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-card { padding: 18px; border-radius: 2px; }
  .cs-projectRow { align-items: flex-start; gap: 13px; padding: 17px 0; }
  .cs-cover--big { width: 64px; height: 64px; flex-basis: 64px; font-size: 24px; }
  .cs-filterBar { align-items: stretch; gap: 12px; }
  .cs-searchBox { flex-basis: 100%; max-width: none; }
  .cs-flowInspector { padding: 20px; }
  .cs-modal { border-radius: 4px; }
  .cs-modalHead { padding: 20px 18px 0; }
  .cs-modalBody { padding: 17px 18px 4px; }
  .cs-modalFoot { padding: 15px 18px 20px; }
  .cs-detailGrid > .cs-card { padding: 18px; }
  .cs-skillLayout { grid-template-columns: minmax(0, 1fr); }
  .cs-skillItem { flex-basis: 190px; }
}
@media (prefers-reduced-motion: reduce) {
  .cs-shell *, .cs-shell *::before, .cs-shell *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; }
}

/* Initial media Skills \u2014 one dark sheet, real generated artifacts. */
.cs-formError { padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--cs-error) 35%, var(--cs-border)); background: color-mix(in srgb, var(--cs-error) 8%, transparent); color: var(--cs-error); font-size: 12.5px; line-height: 1.6; }
.cs-mediaModelLine { display: flex; align-items: center; gap: 10px; min-height: 32px; flex-wrap: wrap; }
.cs-mediaModelName { color: var(--cs-text); font-size: 13px; font-weight: 500; }
.cs-mediaDocs { margin-left: auto; color: var(--cs-muted); font-size: 12px; text-decoration: underline; text-underline-offset: 3px; }
.cs-mediaDocs:hover { color: var(--cs-text); }
.cs-mediaPrompt { min-height: 120px; resize: vertical; }
.cs-mediaResult { display: flex; flex-direction: column; gap: 12px; padding: 14px; border: 1px solid var(--cs-border); background: var(--cs-surface); }
.cs-mediaResultHead { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.cs-mediaResultTitle { color: var(--cs-text); font-size: 13px; font-weight: 500; }
.cs-mediaResultModel { color: var(--cs-muted); font-size: 12px; }
.cs-mediaPending { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.cs-mediaPendingText { flex: 1 1 240px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.55; }
.cs-mediaEmpty { padding: 14px; border: 1px dashed var(--cs-border); color: var(--cs-muted); font-size: 12.5px; text-align: center; }
.cs-mediaArtifact { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.cs-mediaPreview { display: block; width: 100%; max-height: 330px; object-fit: contain; border: 1px solid var(--cs-border); background: var(--cs-ink); }
.cs-mediaAudio { display: block; width: 100%; height: 40px; color-scheme: dark; }
.cs-media3d { display: flex; gap: 12px; align-items: center; padding: 16px; border: 1px solid var(--cs-border); background: var(--cs-surface2); }
.cs-media3dIcon { display: grid; place-items: center; width: 42px; height: 42px; flex: 0 0 42px; border: 1px solid var(--cs-border); color: var(--cs-text); }
.cs-media3dName { color: var(--cs-text); font-size: 13px; font-weight: 500; }
.cs-mediaMeta { color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
.cs-mediaDownload { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; color: var(--cs-text); font-size: 12.5px; text-decoration: underline; text-underline-offset: 3px; }
.cs-mediaDownload:hover { color: var(--cs-muted); }
.cs-mediaHistory { display: flex; flex-direction: column; padding-top: 12px; border-top: 1px solid var(--cs-border); }
.cs-mediaHistoryTitle { margin-bottom: 5px; color: var(--cs-muted); font-size: 11.5px; letter-spacing: .04em; }
.cs-mediaHistoryRow { display: flex; width: 100%; align-items: center; gap: 10px; padding: 9px 2px; border: 0; border-bottom: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; font-size: 12px; }
.cs-mediaHistoryRow:last-child { border-bottom: 0; }
.cs-mediaHistoryRow:hover, .cs-mediaHistoryRow--active { background: var(--cs-brand-soft); }
.cs-mediaHistoryPrompt { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-mediaHistoryTime { flex: 0 0 auto; color: var(--cs-muted); font-size: 11.5px; }
.cs-mediaStatus { flex: 0 0 auto; }
.cs-mediaStatus--succeeded { color: var(--cs-success); }
.cs-mediaStatus--pending { color: var(--cs-warn); }
.cs-mediaStatus--failed { color: var(--cs-error); }

/* Workspace controls: segmented tabs, switches and production board */
.cs-segmented { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border: 1px solid var(--cs-border); border-radius: 999px; background: var(--cs-surface); }
.cs-segment { display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 4px 12px; border: 0; border-radius: 999px; background: transparent; color: var(--cs-muted); font-family: inherit; font-size: 12px; cursor: pointer; }
.cs-segment:hover { color: var(--cs-text); }
.cs-segment--active, .cs-segment--active:hover { background: var(--cs-text); color: var(--cs-on-brand); }
.cs-segmentCount { font-size: 10.5px; opacity: .7; }
.cs-switch { display: inline-flex; align-items: center; gap: 8px; padding: 4px 0; border: 0; background: transparent; color: var(--cs-muted); font-family: inherit; font-size: 12px; cursor: pointer; }
.cs-switch:hover { color: var(--cs-text); }
.cs-switchTrack { position: relative; display: inline-block; width: 30px; height: 16px; flex: 0 0 30px; padding: 2px; border: 1px solid var(--cs-border-strong); border-radius: 999px; transition: background .15s, border-color .15s; }
.cs-switchThumb { display: block; width: 10px; height: 10px; border-radius: 50%; background: var(--cs-muted); transition: transform .15s, background .15s; }
.cs-switch--on { color: var(--cs-text); }
.cs-switch--on .cs-switchTrack { border-color: var(--cs-text); background: var(--cs-text); }
.cs-switch--on .cs-switchThumb { background: var(--cs-on-brand); transform: translateX(14px); }
.cs-switch:disabled { cursor: default; opacity: .5; }

.cs-kpiRow { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0; margin: 0 0 28px; border-top: 1px solid var(--cs-border-strong); border-bottom: 1px solid var(--cs-border); }
.cs-kpi { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 14px 18px 15px 0; border: 0; border-right: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; font-family: inherit; cursor: pointer; }
.cs-kpi:last-child { border-right: 0; }
.cs-kpi:hover { background: var(--cs-surface); }
.cs-kpiTop { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: var(--cs-muted); font-size: 12px; }
.cs-kpiValue { font-size: 34px; font-weight: 330; letter-spacing: -.045em; line-height: 1.05; }
.cs-kpiCaption { color: var(--cs-muted); font-size: 11px; line-height: 1.4; }
.cs-boardSection { margin-top: 2px; }
.cs-board { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; align-items: start; margin-top: 14px; }
.cs-boardCol { min-width: 0; min-height: 190px; padding: 0 0 10px; border-top: 2px solid var(--cs-tone, var(--cs-border-strong)); }
.cs-boardCol--idea { --cs-tone: var(--cs-idle); }
.cs-boardCol--needs_changes { --cs-tone: var(--cs-error); }
.cs-boardCol--in_review { --cs-tone: var(--cs-warn); }
.cs-boardCol--approved { --cs-tone: var(--cs-success); }
.cs-boardCol--exported { --cs-tone: var(--cs-blue); }
.cs-boardColHead { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0; padding: 11px 2px 12px; color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
.cs-boardColLabel { display: inline-flex; align-items: center; gap: 7px; }
.cs-boardColLabel::before { display: block; width: 6px; height: 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); content: ""; }
.cs-boardColCount { color: var(--cs-muted); font-size: 11px; font-weight: 400; }
.cs-boardCards { display: flex; flex-direction: column; gap: 7px; }
.cs-boardCard { display: flex; flex-direction: column; gap: 7px; width: 100%; min-width: 0; padding: 11px 11px 10px; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 75%, transparent); color: var(--cs-text); text-align: left; font-family: inherit; cursor: pointer; transition: border-color .15s, background .15s; }
.cs-boardCard:hover { border-color: var(--cs-border-strong); background: var(--cs-surface); }
.cs-boardCard:focus-visible { outline: 2px solid var(--cs-text); outline-offset: 2px; }
.cs-boardCardChannels { display: flex; flex-wrap: wrap; gap: 5px; }
.cs-boardCardChannels .cs-chip { max-width: 100%; font-size: 10.5px; }
.cs-boardCardTitle { display: -webkit-box; overflow: hidden; font-size: 13px; font-weight: 500; line-height: 1.45; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
.cs-boardCardFoot { display: flex; align-items: center; gap: 7px; min-width: 0; color: var(--cs-muted); font-size: 10.5px; }
.cs-boardCardStat { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }
.cs-boardScore { padding: 1px 5px; border: 1px solid var(--cs-border); border-radius: 999px; color: var(--cs-muted); font-size: 10px; line-height: 1.35; }
.cs-boardArrow { margin-left: auto; display: inline-flex; opacity: .55; }
.cs-boardEmpty { display: block; padding: 10px 2px; color: var(--cs-border-strong); font-size: 13px; }

.cs-overviewFooter { display: grid; grid-template-columns: minmax(0, 1.16fr) minmax(0, 1fr); gap: 30px; margin-top: 32px; }
.cs-overviewBlock { min-width: 0; }
.cs-exportRow { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--cs-border); }
.cs-exportRowMain { display: flex; flex: 1; flex-direction: column; gap: 4px; min-width: 0; padding: 0; border: 0; background: transparent; color: var(--cs-text); text-align: left; font-family: inherit; cursor: pointer; }
.cs-exportRowMain:hover .cs-exportRowTitle { text-decoration: underline; text-underline-offset: 3px; }
.cs-exportRowTitle { overflow: hidden; font-size: 13px; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
.cs-exportRowMeta { overflow: hidden; color: var(--cs-muted); font-size: 11.5px; text-overflow: ellipsis; white-space: nowrap; }
.cs-overviewActivityList { display: flex; flex-direction: column; }
.cs-overviewActivity { display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0; padding: 11px 0; border: 0; border-bottom: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; font-family: inherit; font-size: 12px; }
.cs-overviewActivity--link { cursor: pointer; }
.cs-overviewActivity--link:hover .cs-overviewActivityText { text-decoration: underline; text-underline-offset: 3px; }
.cs-overviewActivityIcon { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; flex: 0 0 22px; border: 1px solid var(--cs-border); color: var(--cs-muted); }
.cs-overviewActivityText { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-overviewActivityTime { flex: 0 0 auto; color: var(--cs-muted); font-size: 11px; white-space: nowrap; }

.cs-contentControls { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.cs-channelFilter { width: 126px; min-height: 34px; padding-top: 6px; padding-bottom: 6px; font-size: 12px; }
.cs-filterBar--pills { margin-top: -10px; justify-content: flex-start; }

/* Asset library + channel attachment tray + publish package */
.cs-assetToolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 14px; margin: 4px 0 18px; }
.cs-assetCount { margin-left: auto; color: var(--cs-muted); font-size: 12px; white-space: nowrap; }
.cs-assetGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.cs-assetCard { display: flex; flex-direction: column; min-width: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 55%, transparent); }
.cs-assetStage { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 16 / 10; overflow: hidden; background: var(--cs-ink); }
.cs-assetKind { position: absolute; top: 9px; left: 9px; z-index: 2; display: inline-flex; align-items: center; gap: 4px; padding: 3px 7px; border: 1px solid var(--cs-ink-border); background: color-mix(in srgb, var(--cs-ink) 90%, transparent); color: var(--cs-ink-bone); font-size: 10.5px; }
.cs-assetImage { width: 100%; height: 100%; object-fit: cover; display: block; }
.cs-assetVideo { width: 100%; height: 100%; object-fit: contain; display: block; background: var(--cs-ink); }
.cs-assetAudioWrap { display: flex; flex-direction: column; align-items: center; gap: 14px; width: 72%; }
.cs-assetAudioMark { display: inline-flex; color: var(--cs-ink-muted); }
.cs-assetAudio { width: 100%; height: 36px; color-scheme: dark; }
.cs-asset3d { display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--cs-ink-muted); font-size: 12px; }
.cs-assetBody { display: flex; flex: 1; flex-direction: column; gap: 8px; padding: 13px 14px 14px; }
.cs-assetBody .cs-assetMeta { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0; overflow: hidden; color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
.cs-assetPrompt { display: -webkit-box; overflow: hidden; color: var(--cs-text); font-size: 13px; font-weight: 500; line-height: 1.5; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.cs-assetUsage { display: flex; flex-wrap: wrap; gap: 5px; min-height: 24px; align-items: center; }
.cs-assetUse { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 3px 7px; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-text); font-family: inherit; font-size: 10.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
.cs-assetUse:hover { border-color: var(--cs-border-strong); }
.cs-assetUseDot { width: 5px; height: 5px; flex: 0 0 5px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }
.cs-assetUnused { color: var(--cs-muted); font-size: 11px; }
.cs-assetActions { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 3px; }
.cs-generatorList { display: flex; flex-direction: column; }
.cs-generatorOption { display: flex; align-items: center; gap: 12px; width: 100%; padding: 13px 2px; border: 0; border-bottom: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; font-family: inherit; cursor: pointer; }
.cs-generatorOption:last-child { border-bottom: 0; }
.cs-generatorOption:hover { background: var(--cs-brand-soft); }
.cs-generatorIcon { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; flex: 0 0 34px; border: 1px solid var(--cs-border); color: var(--cs-text); }
.cs-generatorBody { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.cs-generatorTitle { font-size: 13px; font-weight: 500; }
.cs-generatorName { overflow: hidden; color: var(--cs-muted); font-size: 11.5px; text-overflow: ellipsis; white-space: nowrap; }
.cs-generatorState { flex: 0 0 auto; color: var(--cs-muted); font-size: 11px; }
.cs-formNote { padding: 8px 10px; border-left: 2px solid var(--cs-warn); background: color-mix(in srgb, var(--cs-warn) 8%, transparent); color: var(--cs-warn); font-size: 12px; line-height: 1.5; }

.cs-channelAssets { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
.cs-channelAssetsHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.cs-channelAssetsTitle { display: inline-flex; align-items: center; gap: 7px; color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
.cs-attachmentCount { display: inline-flex; justify-content: center; min-width: 18px; padding: 1px 6px; border-radius: 999px; background: var(--cs-surface2); color: var(--cs-muted); font-size: 10.5px; font-weight: 400; }
.cs-attachmentGrid { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.cs-attachment { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 8px; border: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface) 64%, transparent); }
.cs-attachmentThumb { display: flex; align-items: center; justify-content: center; width: 42px; height: 42px; flex: 0 0 42px; overflow: hidden; border: 1px solid var(--cs-border); background: var(--cs-surface2); color: var(--cs-muted); }
.cs-attachmentThumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.cs-attachmentBody { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
.cs-attachmentName { overflow: hidden; color: var(--cs-text); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.cs-attachmentMeta { color: var(--cs-muted); font-size: 10.5px; }
.cs-attachmentRemove { width: 27px; height: 27px; flex: 0 0 27px; border-color: transparent; color: var(--cs-muted); }
.cs-attachmentRemove:hover { border-color: var(--cs-border); color: var(--cs-text); }
.cs-attachmentEmpty { display: flex; align-items: center; gap: 8px; width: 100%; margin-top: 9px; padding: 9px 10px; border: 1px dashed var(--cs-border); background: transparent; color: var(--cs-muted); font-family: inherit; font-size: 12px; text-align: left; cursor: pointer; }
.cs-attachmentEmpty:hover { border-color: var(--cs-border-strong); color: var(--cs-text); }
.cs-publishZip { width: 100%; justify-content: center; margin-top: 12px; }
.cs-publishGroup { border-bottom: 1px solid var(--cs-border); }
.cs-publishGroup .cs-publishFile { border-bottom: 0; }
.cs-shell a.cs-publishMediaFile { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; margin: -3px 0 0 20px; padding: 2px 0 9px; color: var(--cs-muted); font-size: 11px; text-decoration: none; }
.cs-shell a.cs-publishMediaFile:hover { color: var(--cs-text); text-decoration: underline; text-underline-offset: 2px; }
.cs-publishMediaFile > span:first-child { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
.cs-publishMediaBytes { flex: 0 0 auto; font-size: 10.5px; }

.cs-pickerTools { margin-bottom: 10px; }
.cs-pickerGrid { display: flex; flex-direction: column; max-height: 52vh; overflow: auto; }
.cs-pickerItem { display: flex; align-items: center; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--cs-border); }
.cs-pickerItem:last-child { border-bottom: 0; }
.cs-pickerPreview { display: flex; align-items: center; justify-content: center; width: 64px; height: 48px; flex: 0 0 64px; overflow: hidden; border: 1px solid var(--cs-border); background: var(--cs-ink); color: var(--cs-ink-muted); }
.cs-pickerPreview img { width: 100%; height: 100%; object-fit: cover; display: block; }
.cs-pickerInfo { flex: 1; min-width: 0; }
.cs-pickerPrompt { overflow: hidden; color: var(--cs-text); font-size: 12.5px; text-overflow: ellipsis; white-space: nowrap; }
.cs-pickerMeta { margin-top: 3px; color: var(--cs-muted); font-size: 11px; }
.cs-flowScope { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }

/* v0.2 \u2014 context-first CRUD and real A/B Skill evaluation */
.cs-roleTitle { min-width: 0; }
.cs-roleBrief { margin-top: 3px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
.cs-channelHeadActions { display: flex; align-items: center; gap: 8px; }
.cs-channelHeadActions .cs-iconButton, .cs-channelActions .cs-iconButton { width: 28px; height: 28px; border-radius: 8px; }
.cs-channelActions { display: flex; align-items: center; flex: 0 0 auto; gap: 4px; }
.cs-channelTop--compact { flex-wrap: nowrap; }
.cs-channelTop--compact .cs-channelFormat { flex: 1; min-width: 0; margin-left: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-channelContext { margin: 11px 0 0; color: var(--cs-text); font-size: 12px; line-height: 1.65; white-space: pre-line; }
.cs-channelFoot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 12px; color: var(--cs-muted); font-size: 11px; }
.cs-compareGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
.cs-compareCard { min-width: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface2); }
.cs-compareHead { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--cs-border); }
.cs-compareLabel { font-size: 12px; font-weight: 650; }
.cs-compareMeta { margin-left: auto; color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
.cs-compareOutput { max-height: 330px; min-height: 120px; overflow: auto; padding: 12px; color: var(--cs-text); font-size: 12px; line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
.cs-compareFoot { display: flex; align-items: center; gap: 5px; padding: 8px 12px; border-top: 1px solid var(--cs-border); color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; }
.cs-compareControls { display: flex; align-items: center; gap: 10px; margin-top: 4px; }
.cs-compareCriteria { flex: 1; min-width: 0; }
.cs-compareHint { margin-top: 6px; color: var(--cs-warn); font-size: 11.5px; line-height: 1.5; }
.cs-judgePanel { margin-top: 14px; padding: 14px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface); }
.cs-judgeHead { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.cs-judgeTitle { font-size: 12px; font-weight: 680; }
.cs-judgeScore { color: var(--cs-text); font-size: 12px; font-variant-numeric: tabular-nums; }
.cs-judgeSummary { margin: 10px 0 0; font-size: 12.5px; line-height: 1.65; }
.cs-judgeReasons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 10px; }
.cs-judgeReasons ul { margin: 5px 0 0; padding-left: 17px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; }
.cs-modalSummaryMeta { white-space: pre-line; }

@media (max-width: 1100px) {
  .cs-board { grid-template-columns: repeat(5, minmax(210px, 1fr)); overflow-x: auto; padding-bottom: 6px; }
  .cs-assetGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 800px) {
  .cs-kpiRow { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-kpi:nth-child(2) { border-right: 0; }
  .cs-kpi:nth-child(n+3) { border-top: 1px solid var(--cs-border); }
  .cs-overviewFooter { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .cs-assetGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-contentControls { width: 100%; margin-left: 0; }
  .cs-channelFilter { flex: 1; }
  .cs-compareGrid, .cs-judgeReasons { grid-template-columns: minmax(0, 1fr); }
  .cs-compareControls { align-items: stretch; flex-direction: column; }
}
`;

  // src/client/factory.tsx
  var import_jsx_runtime4 = __toESM(require_jsx_runtime(), 1);
  var NAV_ITEMS = [
    { key: "overview", label: "\u603B\u89C8", icon: "home" },
    { key: "content", label: "\u5185\u5BB9", icon: "file" },
    { key: "assets", label: "\u7D20\u6750\u5E93", icon: "image" },
    { key: "flows", label: "\u521B\u4F5C\u6D41", icon: "flow" },
    { key: "roles", label: "\u5C97\u4F4D", icon: "role" },
    { key: "skills", label: "Skill", icon: "skill" },
    { key: "capabilities", label: "\u6A21\u578B\u4E0E\u6E20\u9053", icon: "capability" }
  ];
  function createClientPlugin(React) {
    const { useState, useEffect, useRef } = React;
    const core = createCore(React);
    const content = createContentPages(React, core);
    const studio = createStudioPages(React, core);
    const { Icon } = core;
    function StudioIcon({ size = 20 }) {
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { display: "grid", placeItems: "center", width: size, height: size, color: "inherit" }, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "sparkle", size: Math.max(15, Number(size) - 3) }) });
    }
    function App(props = {}) {
      const api = props.__api || defaultApi;
      const [snapshot, setSnapshot] = useState(null);
      const [loading, setLoading] = useState(true);
      const [loadError, setLoadError] = useState("");
      const [busy, setBusy] = useState(false);
      const busyRef = useRef(false);
      const alive = useRef(true);
      const toastSeq = useRef(0);
      const [toast, setToast] = useState(null);
      const [view, setView] = useState(props.__view || "overview");
      const [projectId, setProjectId] = useState(null);
      const [newProjectOpen, setNewProjectOpen] = useState(false);
      const scrollRef = useRef(null);
      function notify(message, kind = "success") {
        toastSeq.current += 1;
        setToast({ id: toastSeq.current, message, kind });
      }
      async function loadInitial() {
        setLoading(true);
        setLoadError("");
        try {
          const data = await api.snapshot();
          if (!alive.current) return;
          setSnapshot(data);
          setLoading(false);
        } catch (error) {
          if (!alive.current) return;
          setLoadError(error instanceof Error ? error.message : "\u65E0\u6CD5\u8BFB\u53D6\u672C\u5730\u5DE5\u4F5C\u533A\u3002");
          setLoading(false);
        }
      }
      useEffect(() => {
        alive.current = true;
        void loadInitial();
        return () => {
          alive.current = false;
        };
      }, []);
      useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => {
          setToast((current) => current && current.id === toast.id ? null : current);
        }, 3600);
        return () => clearTimeout(timer);
      }, [toast]);
      useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
      }, [view, projectId]);
      async function refresh() {
        if (busyRef.current) return;
        busyRef.current = true;
        setBusy(true);
        try {
          const data = await api.snapshot();
          if (!alive.current) return;
          setSnapshot(data);
          notify("\u5DF2\u5237\u65B0\u672C\u5730\u5DE5\u4F5C\u533A\u3002", "info");
        } catch (error) {
          if (alive.current) notify(error instanceof Error ? error.message : "\u5237\u65B0\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", "error");
        } finally {
          busyRef.current = false;
          if (alive.current) setBusy(false);
        }
      }
      async function runAction(type, payload = {}, successMessage) {
        if (busyRef.current) return null;
        busyRef.current = true;
        setBusy(true);
        try {
          const response = await api.action(type, payload);
          if (!alive.current) return response;
          setSnapshot(response.snapshot);
          if (successMessage) notify(successMessage, "success");
          return response;
        } catch (error) {
          if (alive.current) notify(error instanceof Error ? error.message : "\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", "error");
          return null;
        } finally {
          busyRef.current = false;
          if (alive.current) setBusy(false);
        }
      }
      function navigate(next) {
        setView(next);
        if (next === "content") setProjectId(null);
      }
      function openProject(id) {
        setProjectId(id);
        setView("content");
      }
      const project = snapshot?.projects.find((item) => item.id === projectId) ?? null;
      const pendingContent = snapshot ? snapshot.projects.filter((item) => item.status === "in_review" || item.status === "needs_changes").length : 0;
      const pendingSkills = snapshot ? snapshot.skills.filter(isSkillDraftChanged).length : 0;
      const navBadges = {
        content: { count: pendingContent, unit: "\u5F85\u5904\u7406" },
        skills: { count: pendingSkills, unit: "\u5F85\u53D1\u5E03" }
      };
      const currentNav = NAV_ITEMS.find((item) => item.key === view) ?? NAV_ITEMS[0];
      let page = null;
      if (snapshot) {
        if (view === "overview") {
          page = /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            content.OverviewPage,
            {
              snapshot,
              onOpenProject: openProject,
              onNavigate: navigate,
              onNewProject: () => setNewProjectOpen(true),
              exportPackageUrl: api.exportPackageUrl ? (exportId) => api.exportPackageUrl(exportId) : void 0
            }
          );
        } else if (view === "content") {
          page = project ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            content.ProjectDetailPage,
            {
              snapshot,
              project,
              onBack: () => {
                setView("content");
                setProjectId(null);
              },
              runAction,
              exportUrl: (exportId, fileKey) => api.exportUrl(exportId, fileKey),
              exportMediaUrl: api.exportMediaUrl ? (exportId, key) => api.exportMediaUrl(exportId, key) : void 0,
              exportPackageUrl: api.exportPackageUrl ? (exportId) => api.exportPackageUrl(exportId) : void 0,
              mediaUrl: api.mediaUrl ? (mediaId) => api.mediaUrl(mediaId) : void 0,
              onOpenAssets: () => navigate("assets")
            },
            project.id
          ) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            content.ContentListPage,
            {
              snapshot,
              onOpenProject: openProject,
              onNewProject: () => setNewProjectOpen(true)
            }
          );
        } else if (view === "assets") {
          page = /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            studio.AssetsPage,
            {
              snapshot,
              runAction,
              api,
              onOpenProject: openProject
            }
          );
        } else if (view === "flows") {
          page = /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            studio.FlowsPage,
            {
              snapshot,
              onOpenProject: openProject,
              onNewProject: () => setNewProjectOpen(true),
              runAction
            }
          );
        } else if (view === "roles") {
          page = /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(studio.RolesPage, { snapshot, runAction });
        } else if (view === "skills") {
          page = /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(studio.SkillsPage, { snapshot, runAction, api });
        } else if (view === "capabilities") {
          page = /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(studio.CapabilitiesPage, { snapshot, runAction });
        }
      }
      const toastIcon = toast?.kind === "error" ? "alert" : toast?.kind === "success" ? "check" : "info";
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-shell", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("style", { children: STUDIO_CSS }),
        snapshot ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("aside", { className: "cs-sidebar", "aria-label": `${PRODUCT_NAME} \u5BFC\u822A`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: "cs-brand", onClick: () => navigate("overview"), "aria-label": "\u8FD4\u56DE\u5DE5\u4F5C\u53F0\u603B\u89C8", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-brandMark", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "sparkle", size: 20 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "cs-brandText", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-brandTitle", children: PRODUCT_NAME }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-brandSub", children: PRODUCT_NAME_EN })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: "cs-newBtn", onClick: () => setNewProjectOpen(true), children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "plus", size: 16 }),
              " \u65B0\u5EFA\u9009\u9898"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("nav", { className: "cs-nav", "aria-label": "\u5DE5\u4F5C\u533A", children: NAV_ITEMS.map((item) => {
              const active = view === item.key;
              const badge = navBadges[item.key];
              const badgeCount = badge?.count ?? 0;
              return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                "button",
                {
                  type: "button",
                  className: `cs-navItem${active ? " cs-navItem--active" : ""}`,
                  onClick: () => navigate(item.key),
                  "aria-current": active ? "page" : void 0,
                  "aria-label": badge && badgeCount ? `${item.label} ${badgeCount}` : void 0,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-navIcon", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: item.icon, size: 18 }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-navLabel", children: item.label }),
                    badge && badgeCount ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "cs-navBadge", title: `${badgeCount} \u9879${badge.unit}`, children: [
                      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-navBadgeUnit", "aria-hidden": "true", children: badge.unit }),
                      badgeCount
                    ] }) : null
                  ]
                },
                item.key
              );
            }) }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-sidebarFoot", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-localCard", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-localDot" }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-localText", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-localTitle", children: "\u672C\u5730\u5DF2\u4FDD\u5B58" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-localSub", children: "\u4EC5\u672C\u673A" })
              ] })
            ] }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-main", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("header", { className: "cs-topbar", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-crumb", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: PRODUCT_NAME }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-crumbSep", children: "/" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-crumbCurrent", children: currentNav?.label ?? "\u603B\u89C8" }),
                busy ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-metaText", children: "\xB7 \u5904\u7406\u4E2D\u2026" }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-topMeta", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "cs-enginePill", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-pulseDot" }),
                  " DSH \u6A21\u578B"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "cs-refreshBtn", onClick: refresh, "aria-label": "\u5237\u65B0\u5DE5\u4F5C\u533A", title: "\u5237\u65B0\u5DE5\u4F5C\u533A", disabled: busy, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "refresh", size: 16 }) })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-scroll", ref: scrollRef, children: page })
          ] }),
          newProjectOpen ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            content.NewProjectModal,
            {
              snapshot,
              onClose: () => setNewProjectOpen(false),
              onCreated: (id) => {
                setNewProjectOpen(false);
                openProject(id);
              },
              runAction
            }
          ) : null
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-loadingScreen", role: "status", "aria-live": "polite", children: loading ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-spinner" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-loadingTitle", children: "\u6B63\u5728\u6253\u5F00\u672C\u5730\u5DE5\u4F5C\u533A" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-loadingText", children: "\u8BFB\u53D6\u9009\u9898\u3001\u5C97\u4F4D\u4E0E Skill\u2026" })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-loadError", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-emptyIcon", style: { margin: "0 auto 13px" }, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "alert", size: 21 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-loadingTitle", children: "\u6CA1\u80FD\u6253\u5F00\u5DE5\u4F5C\u533A" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-loadingText", style: { marginTop: 7 }, children: loadError || "\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: "cs-btn cs-btn--primary", style: { marginTop: 16 }, onClick: loadInitial, children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "refresh", size: 15 }),
            " \u91CD\u65B0\u52A0\u8F7D"
          ] })
        ] }) }),
        toast ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: `cs-toast cs-toast--${toast.kind}`, role: "status", "aria-live": "polite", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "cs-toastIcon", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: toastIcon, size: 12 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: toast.message })
        ] }) : null
      ] });
    }
    function apply(ctx) {
      ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: "creator-studio" }, App));
      ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
        name: "sidebar.panellist",
        id: "creator-studio",
        order: 12,
        label: PRODUCT_NAME
      }, StudioIcon));
    }
    return {
      inject: ["slots"],
      apply,
      App,
      Icon,
      __components: {
        ...content,
        ...studio,
        ...core
      }
    };
  }

  // src/client/bootstrap.ts
  var runtime = window;
  runtime.__ModuleLoader__.load({
    id: PLUGIN_ID,
    factory(require2) {
      return createClientPlugin(require2("react"));
    }
  });
})();
