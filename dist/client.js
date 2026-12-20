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
                } catch (x2) {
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
          } catch (x2) {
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
            for (var i2 = 0; i2 < children.length; i2++)
              nameSoFar = children[i2], type = childKey + getElementKey(nameSoFar, i2), invokeCallback += mapIntoArray(
                nameSoFar,
                array,
                escapedPrefix,
                type,
                callback
              );
          else if (i2 = getIteratorFn(children), "function" === typeof i2)
            for (i2 === children.entries && (didWarnAboutMaps || console.warn(
              "Using Maps as children is not supported. Use an array of keyed ReactElements instead."
            ), didWarnAboutMaps = true), children = i2.call(children), i2 = 0; !(nameSoFar = children.next()).done; )
              nameSoFar = nameSoFar.value, type = childKey + getElementKey(nameSoFar, i2++), invokeCallback += mapIntoArray(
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
            var i2 = 0;
            try {
              for (; i2 < queue.length; i2++) {
                var callback = queue[i2];
                do {
                  ReactSharedInternals.didUsePromise = false;
                  var continuation = callback(false);
                  if (null !== continuation) {
                    if (ReactSharedInternals.didUsePromise) {
                      queue[i2] = callback;
                      queue.splice(0, i2);
                      return;
                    }
                    callback = continuation;
                  } else break;
                } while (1);
              }
              queue.length = 0;
            } catch (error) {
              queue.splice(0, i2 + 1), ReactSharedInternals.thrownErrors.push(error);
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
            for (var i2 = 0; i2 < propName; i2++)
              JSCompiler_inline_result[i2] = arguments[i2 + 2];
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
          for (var i2 = 2; i2 < arguments.length; i2++)
            validateChildKeys(arguments[i2]);
          var propName;
          i2 = {};
          var key = null;
          if (null != config)
            for (propName in didWarnAboutOldJSXRuntime || !("__self" in config) || "key" in config || (didWarnAboutOldJSXRuntime = true, console.warn(
              "Your app (or one of its dependencies) is using an outdated JSX transform. Update to the modern JSX transform for faster performance: https://react.dev/link/new-jsx-transform"
            )), hasValidKey(config) && (checkKeyStringCoercion(config.key), key = "" + config.key), config)
              hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (i2[propName] = config[propName]);
          var childrenLength = arguments.length - 2;
          if (1 === childrenLength) i2.children = children;
          else if (1 < childrenLength) {
            for (var childArray = Array(childrenLength), _i = 0; _i < childrenLength; _i++)
              childArray[_i] = arguments[_i + 2];
            Object.freeze && Object.freeze(childArray);
            i2.children = childArray;
          }
          if (type && type.defaultProps)
            for (propName in childrenLength = type.defaultProps, childrenLength)
              void 0 === i2[propName] && (i2[propName] = childrenLength[propName]);
          key && defineKeyPropWarningGetter(
            i2,
            "function" === typeof type ? type.displayName || type.name || "Unknown" : type
          );
          (propName = 1e4 > ReactSharedInternals.recentlyCreatedOwnerStacks++) ? (childArray = Error.stackTraceLimit, Error.stackTraceLimit = 10, childrenLength = Error("react-stack-top-frame"), Error.stackTraceLimit = childArray) : childrenLength = unknownOwnerDebugStack;
          return ReactElement(
            type,
            key,
            i2,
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
                } catch (x2) {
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
          } catch (x2) {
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
  var DSH_ENVIRONMENT_ID = "dsh";
  var MAX_CREATION_ATTACHMENTS = 8;
  var MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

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
      }
    };
  }
  var defaultApi = createApi();

  // src/client/icons.ts
  var ICON_PATHS = {
    home: ["M3 11.5 12 4l9 7.5V21H3z", "M9 21v-6h6v6"],
    file: ["M6 3h8l4 4v14H6z", "M14 3v4h4", "M9 12h6", "M9 16h6"],
    folder: ["M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"],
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
    copy: ["M8 8h11v12H8z", "M5 16H4V4h11v1"],
    paperclip: ["M21 11.5l-8.8 8.8a5 5 0 0 1-7.1-7.1l9-9a3.3 3.3 0 0 1 4.7 4.7l-9 9a1.7 1.7 0 0 1-2.4-2.4l8.2-8.2"],
    upload: ["M12 16V4", "M7 9l5-5 5 5", "M4 20h16"],
    archive: ["M3 7h18v4H3z", "M5 11v9h14v-9", "M9 15h6"],
    platform: ["M12 3l9 4.5-9 4.5-9-4.5z", "M3 12l9 4.5 9-4.5", "M3 16.5L12 21l9-4.5"],
    settings: ["M4 7h8", "M16 7h4", "M4 17h4", "M12 17h8", "M14 4v6", "M10 14v6"]
  };

  // src/client/ui-kit.tsx
  var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
  var ROLE_TONES = ["#3B82F6", "#7C5CFF", "#F25F7A", "#D97706", "#0EA5A4", "#8B5CF6", "#EC4899"];
  function roleTone(role) {
    const name = role.name || "";
    let hash = 0;
    for (const char of name) hash = hash * 31 + char.codePointAt(0) >>> 0;
    return ROLE_TONES[hash % ROLE_TONES.length];
  }
  function roleInitial(role) {
    return Array.from(role.name.trim())[0] ?? "B";
  }
  function cx(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  var SEGMENTED_CLASSES = {
    pill: { group: "cs-createModes", item: "cs-createMode", active: "cs-createMode--active", count: "cs-createModeCount" },
    compact: { group: "cs-recordFilters", item: "cs-recordFilter", active: "cs-recordFilter--active", count: "cs-recordCount" },
    tabs: { group: "cs-briefTabs", item: "cs-briefTab", active: "cs-briefTab--active" }
  };
  function createUiKit(React) {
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
    function Spinner({ size = 14 }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-spinner", style: { width: size, height: size } });
    }
    function Button({
      variant = "secondary",
      size = "md",
      icon,
      iconAfter,
      iconSize,
      loading = false,
      loadingLabel,
      className,
      type = "button",
      disabled = false,
      children,
      ...rest
    }) {
      const variantClass = variant === "primary" ? "cs-btn--primary" : variant === "quiet" ? "cs-btn--subtle" : variant === "danger" ? "cs-btn--danger" : "";
      const resolvedIconSize = iconSize ?? (size === "sm" ? 13 : 15);
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type,
          className: cx("cs-btn", variantClass, size === "sm" && "cs-btn--sm", className),
          disabled: disabled || loading,
          "aria-busy": loading || void 0,
          ...rest,
          children: [
            loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Spinner, { size: size === "sm" ? 13 : 14 }) : icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: icon, size: resolvedIconSize }) : null,
            loading && loadingLabel ? loadingLabel : children,
            !loading && iconAfter ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: iconAfter, size: resolvedIconSize }) : null
          ]
        }
      );
    }
    function IconButton({
      icon,
      label,
      title,
      tone = "default",
      iconSize = 14,
      className,
      type = "button",
      disabled = false,
      ...rest
    }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type,
          className: cx("cs-iconButton", tone === "danger" && "cs-iconButton--danger", className),
          "aria-label": label,
          title: title ?? label,
          disabled,
          ...rest,
          children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: icon, size: iconSize })
        }
      );
    }
    function Card({ as: Tag = "article", className, children, ...rest }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { className: cx("cs-surface", className), ...rest, children });
    }
    function Badge({ tone = "neutral", children }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `cs-badge cs-badge--${tone}`, children });
    }
    function Chip({ tone, small = false, dot = false, className, children, ...rest }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "span",
        {
          className: cx("cs-chip", small && "cs-chip--sm", className),
          style: tone ? { "--cs-tone": tone } : void 0,
          ...rest,
          children: [
            dot ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-chipIcon" }) : null,
            children
          ]
        }
      );
    }
    function ChannelChip({ channel, small = false }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, { small, tone: channel.color, dot: true, children: channel.name });
    }
    function RoleAvatar({ role, size = "sm" }) {
      const modifier = size === "big" ? " cs-avatar--big" : size === "role" ? " cs-avatar--role" : "";
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "span",
        {
          className: `cs-avatar${modifier}`,
          style: { "--cs-tone": roleTone(role) },
          title: role.name,
          "aria-label": role.name,
          children: roleInitial(role)
        }
      );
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
    function PageHeading({ title, description, actions }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "cs-viewHead", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-viewTitleRow", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "cs-viewTitleBlock", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "cs-viewTitle", children: title }),
          description ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "cs-viewSub", children: description }) : null
        ] }) }),
        actions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-headActions", children: actions }) : null
      ] });
    }
    function Field({ label, hint, children, className }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: cx("cs-field", className), children: [
        label ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-fieldLabel", children: label }) : null,
        children,
        hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-fieldHint", children: hint }) : null
      ] });
    }
    function FieldGroup({ label, children, className }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cx("cs-field", className), children: [
        label ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-fieldLabel", children: label }) : null,
        children
      ] });
    }
    function FormGrid({ children, className }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cx("cs-formGrid", className), children });
    }
    function TextInput({ className, ...rest }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: cx("cs-input", className), ...rest });
    }
    function TextArea({ className, ...rest }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: cx("cs-textarea", className), ...rest });
    }
    function Select({ className, children, ...rest }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: cx("cs-select", className), ...rest, children });
    }
    function FileInput({ label, inputRef, className, ...rest }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { ref: inputRef, className: cx("cs-fileInput", className), "aria-label": label, ...rest });
    }
    function SegmentedControl({ ariaLabel, value, onChange, items, variant = "pill", className }) {
      const styles = SEGMENTED_CLASSES[variant];
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cx(styles.group, className), role: "group", "aria-label": ariaLabel, children: items.map((item) => {
        const active = item.value === value;
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: cx(styles.item, active && styles.active),
            "aria-pressed": active,
            onClick: () => onChange(item.value),
            children: [
              item.label,
              styles.count && item.count !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.count, children: item.count }) : null
            ]
          },
          item.value
        );
      }) });
    }
    function Notice({ tone = "warn", icon, action, children, className }) {
      const warn = tone === "warn";
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cx("cs-inlineNotice", warn && "cs-inlineNotice--warn", className), role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: icon ?? (warn ? "alert" : "info"), size: 15 }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children }),
        action ?? null
      ] });
    }
    function InlineError({ children, className }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cx("cs-uploadError", className), role: "alert", children });
    }
    function InlineLoading({ label, className }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cx("cs-inlineLoading", className), role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Spinner, { size: 22 }),
        " ",
        label
      ] });
    }
    function EmptyState({ icon, title, description, inline = false, className, children }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cx("cs-empty", inline && "cs-empty--inline", className), children: [
        icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: icon, size: 22 }) }) : null,
        title ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-emptyTitle", children: title }) : null,
        description ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cs-emptyText", children: description }) : null,
        children
      ] });
    }
    function SectionHeader({ title, actions, className }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: cx("cs-sectionHead", className), children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "cs-sectionTitle", children: title }),
        actions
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
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, { icon: "close", label: "\u5173\u95ED", iconSize: 17, className: "cs-modalClose", onClick: onClose })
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
    function ConfirmDialog({ title, message, confirmLabel = "\u786E\u8BA4\u5220\u9664", onCancel, onConfirm }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        Modal,
        {
          title,
          onClose: onCancel,
          footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { onClick: onCancel, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "danger", onClick: onConfirm, children: confirmLabel })
          ] }),
          children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "cs-confirmText", children: message })
        }
      );
    }
    return {
      Icon,
      Spinner,
      Button,
      IconButton,
      Card,
      Badge,
      Chip,
      ChannelChip,
      RoleAvatar,
      Switch,
      PageHeading,
      Field,
      FieldGroup,
      FormGrid,
      TextInput,
      TextArea,
      Select,
      FileInput,
      SegmentedControl,
      Notice,
      InlineError,
      InlineLoading,
      EmptyState,
      SectionHeader,
      Modal,
      ConfirmDialog
    };
  }

  // src/client/core.tsx
  function stableFilesOf(skill) {
    return skill.versions.find((version) => version.version === skill.stableVersion)?.files ?? [];
  }
  function skillFilesKey(files) {
    return JSON.stringify([...files].map((file) => ({ path: file.path, content: file.content.replace(/\r\n?/g, "\n") })).sort((a, b) => a.path === "SKILL.md" ? -1 : b.path === "SKILL.md" ? 1 : a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  }
  function skillMdText(files) {
    return files.find((file) => file.path === "SKILL.md")?.content ?? "";
  }
  function isSkillDraftChanged(skill) {
    return skillFilesKey(skill.draftFiles) !== skillFilesKey(stableFilesOf(skill));
  }
  function createCore(React) {
    const ui = createUiKit(React);
    return {
      ...ui,
      stableFilesOf,
      skillFilesKey,
      skillMdText,
      isSkillDraftChanged
    };
  }

  // src/client/format.ts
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

  // src/client/pages-create.tsx
  var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
  function stageOf(creation) {
    if (creation.archivedAt) return { label: "\u5DF2\u5F52\u6863", tone: "neutral" };
    if (creation.completedAt) return { label: "\u5DF2\u5B8C\u6210", tone: "success" };
    if (creation.executionSessionId) return { label: "\u8FDB\u884C\u4E2D", tone: "success" };
    if (creation.brief) return { label: "\u5F85\u786E\u8BA4", tone: "warning" };
    return { label: "\u751F\u6210\u4E2D", tone: "info" };
  }
  function excerpt(text, max2 = 48) {
    const oneLine = text.replace(/\s+/g, " ").trim();
    return oneLine.length > max2 ? `${oneLine.slice(0, max2)}\u2026` : oneLine;
  }
  function sizeLabel(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  function attachmentMeta(attachment) {
    if (attachment.kind === "image" && attachment.image) {
      return `${attachment.image.width}\xD7${attachment.image.height} \xB7 ${sizeLabel(attachment.uploadBytes)}`;
    }
    return sizeLabel(attachment.uploadBytes);
  }
  async function fileToBase64(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    const chunk = 32768;
    for (let index = 0; index < bytes.length; index += chunk) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
    }
    return btoa(binary);
  }
  function attachmentIcon(attachment) {
    return attachment.kind === "image" ? "image" : "file";
  }
  function createCreatePages(React, core) {
    const { useState, useEffect, useRef } = React;
    const {
      Icon,
      Spinner,
      Badge,
      Chip,
      RoleAvatar,
      ChannelChip,
      PageHeading,
      Button,
      IconButton,
      Card,
      Field,
      TextInput,
      TextArea,
      Select,
      FileInput,
      SegmentedControl,
      InlineError,
      SectionHeader,
      ConfirmDialog
    } = core;
    function BriefReview({ creation, channels, runAction, onOpenSession }) {
      const brief = creation.brief;
      const [title, setTitle] = useState(brief?.title ?? "");
      const [content, setContent] = useState(brief?.content ?? "");
      const [executing, setExecuting] = useState(false);
      const attachments = creation.attachments ?? [];
      useEffect(() => {
        setTitle(brief?.title ?? "");
        setContent(brief?.content ?? "");
        setExecuting(false);
      }, [creation.id, brief?.submittedAt]);
      const canConfirm = Boolean(title.trim() && content.trim() && !executing);
      async function confirm() {
        setExecuting(true);
        const response = await runAction("creation.execute", { creationId: creation.id, title, content });
        const sessionId = response?.result?.sessionId;
        if (typeof sessionId === "string") {
          await onOpenSession(sessionId);
        }
        setExecuting(false);
      }
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Card, { as: "section", className: "cs-briefReview", id: "cs-brief-review", "aria-label": "\u5F85\u786E\u8BA4\u4EFB\u52A1\u4E66", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-briefTop", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-briefWho", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Badge, { tone: "warning", children: "\u5F85\u786E\u8BA4" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RoleAvatar, { role: { name: creation.roleName } }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-briefRoleName", children: creation.roleName }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-briefChannels", children: creation.channelIds.map((id, index) => {
            const channel = channels.find((item) => item.id === id);
            return channel ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ChannelChip, { channel, small: true }, id) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Chip, { small: true, children: creation.channelNames[index] ?? "\u5E73\u53F0" }, id);
          }) })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          TextInput,
          {
            className: "cs-briefTitleInput",
            value: title,
            onChange: (event) => setTitle(event.target.value),
            "aria-label": "\u4EFB\u52A1\u4E66\u6807\u9898",
            maxLength: 120,
            placeholder: "\u8FD9\u6B21\u521B\u4F5C\u8981\u89E3\u51B3\u7684\u6838\u5FC3\u95EE\u9898"
          }
        ) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          TextArea,
          {
            className: "cs-briefEditor",
            value: content,
            onChange: (event) => setContent(event.target.value),
            "aria-label": "\u4EFB\u52A1\u4E66\u6B63\u6587",
            placeholder: "\u4EFB\u52A1\u4E66\u6B63\u6587"
          }
        ) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { className: "cs-briefIdea", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("summary", { children: "\u539F\u59CB\u60F3\u6CD5" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: creation.idea })
        ] }),
        attachments.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-briefFiles", "aria-label": "\u672C\u6B21\u9644\u4EF6", children: attachments.map((attachment) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-briefFile", title: `${attachment.name} \xB7 ${attachmentMeta(attachment)}`, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: attachmentIcon(attachment), size: 13 }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: attachment.name })
        ] }, attachment.id)) }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-briefFoot", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-briefHint", children: "\u53EA\u6709\u70B9\u51FB\u300C\u5F00\u59CB\u521B\u4F5C\u300D\u624D\u4F1A\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-briefActions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              Button,
              {
                icon: "flow",
                iconSize: 14,
                onClick: () => {
                  void onOpenSession(creation.briefSessionId);
                },
                disabled: executing,
                children: "\u8BA9 Agent \u4FEE\u6539"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              Button,
              {
                variant: "primary",
                icon: "play",
                iconSize: 14,
                loading: executing,
                loadingLabel: "\u6B63\u5728\u542F\u52A8\u2026",
                onClick: () => {
                  void confirm();
                },
                disabled: !canConfirm,
                children: "\u5F00\u59CB\u521B\u4F5C"
              }
            )
          ] })
        ] })
      ] });
    }
    function CreatePage({ snapshot, runAction, onOpenSession }) {
      const roles = snapshot.roles;
      const channels = snapshot.channels;
      const creations = snapshot.creations;
      const savedDraft = snapshot.creationDraft ?? null;
      const draftAttachments = savedDraft?.attachments ?? [];
      const initialRole = savedDraft?.roleId && roles.some((item) => item.id === savedDraft.roleId) ? savedDraft.roleId : roles[0]?.id ?? "";
      const [roleId, setRoleId] = useState(initialRole);
      const [channelIds, setChannelIds] = useState((savedDraft?.channelIds ?? []).filter((id) => channels.some((channel) => channel.id === id)));
      const [idea, setIdea] = useState(savedDraft?.idea ?? "");
      const [working, setWorking] = useState(false);
      const [savingDraft, setSavingDraft] = useState(false);
      const [uploading, setUploading] = useState(false);
      const [attachmentError, setAttachmentError] = useState("");
      const [selectedBriefId, setSelectedBriefId] = useState(null);
      const [recordFilter, setRecordFilter] = useState("current");
      const [deleteTarget, setDeleteTarget] = useState(null);
      const fileInputRef = useRef(null);
      const role = roles.find((item) => item.id === roleId) ?? roles[0] ?? null;
      const selectedChannelIds = channelIds.filter((id) => channels.some((channel) => channel.id === id));
      const activeCreations = creations.filter((item) => !item.archivedAt);
      const pending = activeCreations.filter((item) => Boolean(item.brief) && !item.executionSessionId);
      const selectedPending = pending.find((item) => item.id === selectedBriefId) ?? pending[0] ?? null;
      const waiting = activeCreations.find((item) => !item.brief && !item.executionSessionId) ?? null;
      const [createView, setCreateView] = useState(pending.length ? "review" : "compose");
      const pendingKey = pending.map((item) => item.id).join("|");
      const hadNoPending = useRef(pending.length === 0);
      useEffect(() => {
        if (pending.length && hadNoPending.current) setCreateView("review");
        hadNoPending.current = pending.length === 0;
      }, [pendingKey]);
      const showingReview = createView === "review" && Boolean(selectedPending);
      const archivedCount = creations.length - activeCreations.length;
      const currentCount = activeCreations.length;
      const filterCount = recordFilter === "archived" ? archivedCount : recordFilter === "all" ? creations.length : currentCount;
      const visibleCreations = creations.filter((item) => {
        if (recordFilter === "all") return true;
        if (recordFilter === "archived") return Boolean(item.archivedAt);
        return !item.archivedAt;
      });
      const canStart = Boolean(role && idea.trim() && selectedChannelIds.length && !working && !uploading && !savingDraft);
      const canSaveDraft = Boolean(idea.trim() || draftAttachments.length) && !working && !uploading && !savingDraft;
      const attachDisabled = uploading || working || draftAttachments.length >= MAX_CREATION_ATTACHMENTS;
      function toggleChannel(id) {
        setChannelIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
      }
      async function start(event) {
        event?.preventDefault?.();
        if (!canStart || !role) return;
        setWorking(true);
        const response = await runAction("creation.start", {
          idea: idea.trim(),
          roleId: role.id,
          channelIds: selectedChannelIds,
          attachmentIds: draftAttachments.map((attachment) => attachment.id)
        });
        setWorking(false);
        const sessionId = response?.result?.sessionId;
        if (typeof sessionId === "string") {
          setIdea("");
          await onOpenSession(sessionId);
        }
      }
      async function saveDraft() {
        setSavingDraft(true);
        await runAction("creation.draft.save", {
          idea: idea.trim(),
          roleId: role?.id ?? null,
          channelIds: selectedChannelIds
        }, "\u8349\u7A3F\u5DF2\u4FDD\u5B58\u3002");
        setSavingDraft(false);
      }
      async function clearDraft() {
        const response = await runAction("creation.draft.clear");
        if (!response) return;
        setIdea("");
        setChannelIds([]);
        setRoleId(roles[0]?.id ?? "");
        setAttachmentError("");
      }
      async function uploadFiles(selected) {
        if (!selected.length || uploading || working) return;
        setAttachmentError("");
        setUploading(true);
        let count = draftAttachments.length;
        let uploaded = 0;
        for (const file of selected) {
          if (count >= MAX_CREATION_ATTACHMENTS) {
            setAttachmentError(`\u6BCF\u6B21\u521B\u4F5C\u6700\u591A\u6DFB\u52A0 ${MAX_CREATION_ATTACHMENTS} \u4E2A\u9644\u4EF6\u3002`);
            break;
          }
          if (file.size > MAX_ATTACHMENT_BYTES) {
            setAttachmentError(`\u9644\u4EF6\u300C${file.name}\u300D\u8D85\u8FC7\u5355\u4E2A ${sizeLabel(MAX_ATTACHMENT_BYTES)} \u4E0A\u9650\u3002`);
            break;
          }
          try {
            const data = await fileToBase64(file);
            const response = await runAction("creation.attachment.add", {
              name: file.name,
              mediaType: file.type || "application/octet-stream",
              data
            });
            if (!response) break;
            uploaded += 1;
            count += 1;
          } catch (error) {
            setAttachmentError(error instanceof Error ? error.message : "\u8BFB\u53D6\u9644\u4EF6\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002");
            break;
          }
        }
        if (uploaded > 0) {
          await runAction("creation.draft.save", {
            idea: idea.trim(),
            roleId: role?.id ?? null,
            channelIds: selectedChannelIds
          });
        }
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
      async function removeAttachment(attachment) {
        setAttachmentError("");
        await runAction("creation.attachment.remove", { attachmentId: attachment.id });
      }
      async function reuse(creation) {
        const response = await runAction("creation.reuse", { creationId: creation.id }, "\u5DF2\u8F7D\u5165\u5230\u521B\u4F5C\u8349\u7A3F\u3002");
        if (!response) return;
        const draft = response.snapshot?.creationDraft;
        if (draft) {
          setIdea(draft.idea ?? "");
          setRoleId(draft.roleId && roles.some((item) => item.id === draft.roleId) ? draft.roleId : roles[0]?.id ?? "");
          setChannelIds((draft.channelIds ?? []).filter((id) => channels.some((channel) => channel.id === id)));
          setCreateView("compose");
          setAttachmentError("");
          if (typeof document !== "undefined") {
            const element = document.getElementById("cs-creation-idea");
            if (element && typeof element.focus === "function") element.focus();
          }
        }
      }
      async function complete(creation) {
        await runAction("creation.complete", { creationId: creation.id }, "\u5DF2\u6807\u8BB0\u5B8C\u6210\u3002");
      }
      async function reopen(creation) {
        await runAction("creation.reopen", { creationId: creation.id }, "\u5DF2\u91CD\u65B0\u6253\u5F00\u3002");
      }
      async function archive(creation) {
        await runAction("creation.archive", { creationId: creation.id }, "\u5DF2\u5F52\u6863\u3002");
      }
      async function restore(creation) {
        await runAction("creation.restore", { creationId: creation.id }, "\u5DF2\u6062\u590D\u3002");
      }
      async function deleteRecord(target) {
        await runAction("creation.delete", { creationId: target.id }, "\u521B\u4F5C\u8BB0\u5F55\u5DF2\u5220\u9664\u3002");
        setDeleteTarget(null);
      }
      function reviewBrief(id) {
        setSelectedBriefId(id);
        setCreateView("review");
        if (typeof document !== "undefined") {
          const element = document.getElementById("cs-brief-review");
          if (element && typeof element.scrollIntoView === "function") {
            element.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      }
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-page cs-createPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PageHeading, { title: "\u521B\u4F5C", description: "\u5199\u4E0B\u60F3\u6CD5\uFF0C\u786E\u8BA4\u4EFB\u52A1\u4E66\u540E\u518D\u5F00\u59CB\u521B\u4F5C\u3002" }),
        pending.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          SegmentedControl,
          {
            ariaLabel: "\u521B\u4F5C\u89C6\u56FE",
            variant: "pill",
            value: showingReview ? "review" : "compose",
            onChange: (next) => setCreateView(next),
            items: [
              { value: "review", label: "\u5F85\u786E\u8BA4", count: pending.length },
              { value: "compose", label: "\u65B0\u521B\u4F5C" }
            ]
          }
        ) : null,
        showingReview ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-briefArea", children: [
          pending.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            SegmentedControl,
            {
              ariaLabel: "\u5F85\u786E\u8BA4\u4EFB\u52A1\u4E66\u5217\u8868",
              variant: "tabs",
              value: selectedPending?.id ?? "",
              onChange: (id) => setSelectedBriefId(id),
              items: pending.map((item) => ({ value: item.id, label: excerpt(item.brief?.title ?? "", 26) }))
            }
          ) : null,
          selectedPending ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            BriefReview,
            {
              creation: selectedPending,
              channels,
              runAction,
              onOpenSession
            },
            selectedPending.id
          ) : null
        ] }) : null,
        waiting ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-waitingStrip", role: "status", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-waitingIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "flow", size: 16 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-waitingText", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-waitingTitle", children: [
            "\u300C",
            waiting.roleName,
            "\u300D\u6B63\u5728\u751F\u6210\u4EFB\u52A1\u4E66"
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { size: "sm", onClick: () => {
            void onOpenSession(waiting.briefSessionId);
          }, children: "\u67E5\u770B\u4F1A\u8BDD" })
        ] }) : null,
        !showingReview ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("form", { className: "cs-composer", onSubmit: start, children: [
          savedDraft ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-composerTop", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Badge, { tone: "neutral", children: "\u8349\u7A3F" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              Button,
              {
                variant: "quiet",
                size: "sm",
                className: "cs-quietBtn",
                onClick: () => {
                  void clearDraft();
                },
                disabled: working || uploading || savingDraft,
                "aria-label": "\u6E05\u7A7A\u521B\u4F5C\u8349\u7A3F",
                title: "\u6E05\u7A7A\u5F53\u524D\u8349\u7A3F",
                children: "\u6E05\u7A7A"
              }
            )
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("label", { className: "cs-srOnly", htmlFor: "cs-creation-idea", children: "\u521B\u4F5C\u60F3\u6CD5\u3001\u80CC\u666F\u3001\u8BC9\u6C42\u4E0E\u65B9\u5411" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            TextArea,
            {
              id: "cs-creation-idea",
              className: "cs-composerInput",
              value: idea,
              onChange: (event) => setIdea(event.target.value),
              onKeyDown: (event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  void start();
                }
              },
              placeholder: "\u5199\u4E0B\u4F60\u7684\u60F3\u6CD5\u3001\u80CC\u666F\u3001\u8BC9\u6C42\u548C\u65B9\u5411\u2026",
              "aria-label": "\u521B\u4F5C\u60F3\u6CD5",
              maxLength: 8e3,
              rows: 6
            }
          ),
          draftAttachments.length || uploading || attachmentError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-composerAttachments", children: [
            draftAttachments.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-attachmentList", "aria-label": "\u5DF2\u6DFB\u52A0\u9644\u4EF6", children: draftAttachments.map((attachment) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-attachmentChip", title: `${attachment.name} \xB7 ${attachmentMeta(attachment)}`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-attachmentIcon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: attachmentIcon(attachment), size: 14 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-attachmentText", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-attachmentName", children: attachment.name }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-attachmentMeta", children: attachmentMeta(attachment) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                IconButton,
                {
                  icon: "close",
                  iconSize: 12,
                  label: `\u79FB\u9664\u9644\u4EF6 ${attachment.name}`,
                  title: "\u79FB\u9664\u9644\u4EF6",
                  className: "cs-attachmentRemove",
                  onClick: () => {
                    void removeAttachment(attachment);
                  },
                  disabled: uploading || working
                }
              )
            ] }, attachment.id)) }) : null,
            uploading ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-attachmentUploading", role: "status", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Spinner, { size: 13 }),
              " \u6B63\u5728\u6DFB\u52A0\u9644\u4EF6\u2026"
            ] }) : null,
            attachmentError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(InlineError, { children: attachmentError }) : null
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-composerBar", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-composerControls", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "cs-composerField", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-composerLabel", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "role", size: 13 }),
                  " Bot"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  Select,
                  {
                    className: "cs-composerSelect",
                    "aria-label": "\u9009\u62E9 Bot",
                    value: role?.id ?? "",
                    onChange: (event) => setRoleId(event.target.value),
                    disabled: !roles.length,
                    children: roles.length ? roles.map((item) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: item.id, children: item.name }, item.id)) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "\u8FD8\u6CA1\u6709 Bot" })
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-composerField", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-composerLabel", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "platform", size: 13 }),
                  " \u5E73\u53F0"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-channelPicker", role: "group", "aria-label": "\u9009\u62E9\u4EA4\u4ED8\u5E73\u53F0", children: channels.map((channel) => {
                  const active = selectedChannelIds.includes(channel.id);
                  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                    "button",
                    {
                      type: "button",
                      className: `cs-channelPick${active ? " cs-channelPick--active" : ""}`,
                      style: { "--cs-tone": channel.color },
                      "aria-pressed": active,
                      onClick: () => toggleChannel(channel.id),
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-channelDot" }),
                        " ",
                        channel.name
                      ]
                    },
                    channel.id
                  );
                }) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Button,
                {
                  className: "cs-attachBtn",
                  icon: "paperclip",
                  iconSize: 14,
                  loading: uploading,
                  onClick: () => fileInputRef.current?.click(),
                  disabled: attachDisabled,
                  "aria-label": "\u6DFB\u52A0\u9644\u4EF6",
                  title: draftAttachments.length >= MAX_CREATION_ATTACHMENTS ? `\u6700\u591A\u5DF2\u6DFB\u52A0 ${MAX_CREATION_ATTACHMENTS} \u4E2A\u9644\u4EF6` : `\u6DFB\u52A0\u56FE\u7247\u6216\u6587\u4EF6\uFF08\u5355\u4E2A\u4E0D\u8D85\u8FC7 ${sizeLabel(MAX_ATTACHMENT_BYTES)}\uFF09`,
                  children: "\u9644\u4EF6"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                FileInput,
                {
                  inputRef: fileInputRef,
                  type: "file",
                  multiple: true,
                  label: "\u4E0A\u4F20\u56FE\u7247\u6216\u6587\u4EF6",
                  disabled: uploading || working,
                  onChange: (event) => {
                    const files = Array.from(event.target.files ?? []);
                    void uploadFiles(files);
                  }
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-composerActions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Button,
                {
                  variant: "quiet",
                  className: "cs-draftSave",
                  onClick: () => {
                    void saveDraft();
                  },
                  loading: savingDraft,
                  loadingLabel: "\u4FDD\u5B58\u4E2D\u2026",
                  disabled: !canSaveDraft,
                  title: "\u4FDD\u5B58\u5F53\u524D\u60F3\u6CD5\u3001\u9009\u62E9\u4E0E\u9644\u4EF6\u4E3A\u8349\u7A3F",
                  children: "\u4FDD\u5B58\u8349\u7A3F"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Button,
                {
                  type: "submit",
                  variant: "primary",
                  icon: "play",
                  iconAfter: "arrowRight",
                  className: "cs-composerSend",
                  loading: working,
                  loadingLabel: "\u6B63\u5728\u542F\u52A8\u2026",
                  disabled: !canStart,
                  children: "\u751F\u6210\u4EFB\u52A1\u4E66"
                }
              )
            ] })
          ] })
        ] }) : null,
        creations.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "cs-recent", "aria-label": "\u521B\u4F5C\u8BB0\u5F55", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            SectionHeader,
            {
              title: "\u521B\u4F5C\u8BB0\u5F55",
              className: "cs-recordHead",
              actions: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                SegmentedControl,
                {
                  ariaLabel: "\u7B5B\u9009\u521B\u4F5C\u8BB0\u5F55",
                  variant: "compact",
                  value: recordFilter,
                  onChange: (next) => setRecordFilter(next),
                  items: [
                    { value: "current", label: "\u5F53\u524D", count: currentCount },
                    { value: "archived", label: "\u5DF2\u5F52\u6863", count: archivedCount },
                    { value: "all", label: "\u5168\u90E8", count: creations.length }
                  ]
                }
              )
            }
          ),
          visibleCreations.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { as: "div", className: "cs-sessionList", children: visibleCreations.map((creation) => {
            const stage = stageOf(creation);
            const title = creation.brief?.title || excerpt(creation.idea, 30);
            const archived = Boolean(creation.archivedAt);
            const attachments = creation.attachments ?? [];
            return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "cs-sessionRow", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RoleAvatar, { role: { name: creation.roleName } }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-sessionMain", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-sessionTitleRow", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "cs-sessionTitle", children: title }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Badge, { tone: stage.tone, children: stage.label })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-sessionMeta", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: creation.roleName }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: creation.channelNames.join(" \xB7 ") }),
                  attachments.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "cs-sessionAttachmentCount", title: `${attachments.length} \u4E2A\u9644\u4EF6\uFF1A${attachments.map((item) => item.name).join("\u3001")}`, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "paperclip", size: 12 }),
                    attachments.length
                  ] }) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: relativeTime(creation.createdAt) })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "cs-sessionActions", children: [
                !archived && creation.brief && !creation.executionSessionId ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "primary", size: "sm", onClick: () => reviewBrief(creation.id), children: "\u5BA1\u9605\u4EFB\u52A1\u4E66" }) : null,
                creation.executionSessionId ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  Button,
                  {
                    variant: archived ? "quiet" : "primary",
                    size: "sm",
                    onClick: () => {
                      void onOpenSession(creation.executionSessionId);
                    },
                    children: "\u6253\u5F00\u6267\u884C\u4F1A\u8BDD"
                  }
                ) : null,
                !archived && !creation.brief ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "quiet", size: "sm", onClick: () => {
                  void onOpenSession(creation.briefSessionId);
                }, children: "\u67E5\u770B\u4F1A\u8BDD" }) : null,
                creation.executionSessionId ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "quiet", size: "sm", onClick: () => {
                  void onOpenSession(creation.briefSessionId);
                }, children: "\u4EFB\u52A1\u4E66\u4F1A\u8BDD" }) : null,
                archived ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  Button,
                  {
                    variant: "quiet",
                    size: "sm",
                    onClick: () => {
                      void restore(creation);
                    },
                    "aria-label": `\u6062\u590D\uFF1A${title}`,
                    title: "\u6062\u590D\u5230\u5F53\u524D\u521B\u4F5C",
                    children: "\u6062\u590D"
                  }
                ) : creation.executionSessionId && (creation.completedAt ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  IconButton,
                  {
                    icon: "refresh",
                    label: `\u91CD\u65B0\u6253\u5F00\uFF1A${title}`,
                    title: "\u91CD\u65B0\u6253\u5F00",
                    className: "cs-sessionIconBtn",
                    onClick: () => {
                      void reopen(creation);
                    }
                  }
                ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  IconButton,
                  {
                    icon: "check",
                    label: `\u6807\u8BB0\u5B8C\u6210\uFF1A${title}`,
                    title: "\u6807\u8BB0\u5B8C\u6210",
                    className: "cs-sessionIconBtn",
                    onClick: () => {
                      void complete(creation);
                    }
                  }
                )),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  IconButton,
                  {
                    icon: "copy",
                    label: `\u590D\u7528\u4E3A\u65B0\u521B\u4F5C\uFF1A${title}`,
                    title: "\u590D\u7528\u4E3A\u65B0\u521B\u4F5C",
                    className: "cs-sessionIconBtn",
                    onClick: () => {
                      void reuse(creation);
                    }
                  }
                ),
                archived ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  IconButton,
                  {
                    icon: "trash",
                    tone: "danger",
                    label: `\u5220\u9664\u8BB0\u5F55\uFF1A${title}`,
                    title: "\u5220\u9664\u8BB0\u5F55",
                    className: "cs-sessionIconBtn",
                    onClick: () => setDeleteTarget(creation)
                  }
                ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  IconButton,
                  {
                    icon: "archive",
                    label: `\u5F52\u6863\uFF1A${title}`,
                    title: "\u5F52\u6863",
                    className: "cs-sessionIconBtn",
                    onClick: () => {
                      void archive(creation);
                    }
                  }
                )
              ] })
            ] }, creation.id);
          }) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "cs-recordEmpty", children: recordFilter === "archived" ? "\u6CA1\u6709\u5DF2\u5F52\u6863\u7684\u521B\u4F5C\u3002" : filterCount === 0 && archivedCount > 0 ? "\u5F53\u524D\u6CA1\u6709\u521B\u4F5C\uFF0C\u5DF2\u5F52\u6863\u7684\u8BB0\u5F55\u4ECD\u53EF\u6062\u590D\u3002" : "\u8FD8\u6CA1\u6709\u521B\u4F5C\u8BB0\u5F55\u3002" })
        ] }) : null,
        deleteTarget ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          ConfirmDialog,
          {
            title: "\u5220\u9664\u521B\u4F5C\u8BB0\u5F55",
            message: "\u53EA\u5220\u9664\u96D5\u9F99\u9601\u91CC\u7684\u8FD9\u6761\u8BB0\u5F55\uFF0CDSH \u539F\u4F1A\u8BDD\u4E0D\u4F1A\u88AB\u5220\u9664\u3002",
            confirmLabel: "\u5220\u9664\u8BB0\u5F55",
            onCancel: () => setDeleteTarget(null),
            onConfirm: () => {
              void deleteRecord(deleteTarget);
            }
          }
        ) : null
      ] });
    }
    return { CreatePage, BriefReview };
  }

  // node_modules/.pnpm/fflate@0.8.4/node_modules/fflate/esm/browser.js
  var u8 = Uint8Array;
  var u16 = Uint16Array;
  var i32 = Int32Array;
  var fleb = new u8([
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    2,
    2,
    2,
    2,
    3,
    3,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    0,
    /* unused */
    0,
    0,
    /* impossible */
    0
  ]);
  var fdeb = new u8([
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13,
    /* unused */
    0,
    0
  ]);
  var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var freb = function(eb, start) {
    var b = new u16(31);
    for (var i2 = 0; i2 < 31; ++i2) {
      b[i2] = start += 1 << eb[i2 - 1];
    }
    var r = new i32(b[30]);
    for (var i2 = 1; i2 < 30; ++i2) {
      for (var j = b[i2]; j < b[i2 + 1]; ++j) {
        r[j] = j - b[i2] << 5 | i2;
      }
    }
    return { b, r };
  };
  var _a = freb(fleb, 2);
  var fl = _a.b;
  var revfl = _a.r;
  fl[28] = 258, revfl[258] = 28;
  var _b = freb(fdeb, 0);
  var fd = _b.b;
  var revfd = _b.r;
  var rev = new u16(32768);
  for (i = 0; i < 32768; ++i) {
    x = (i & 43690) >> 1 | (i & 21845) << 1;
    x = (x & 52428) >> 2 | (x & 13107) << 2;
    x = (x & 61680) >> 4 | (x & 3855) << 4;
    rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
  }
  var x;
  var i;
  var hMap = (function(cd, mb, r) {
    var s = cd.length;
    var i2 = 0;
    var l = new u16(mb);
    for (; i2 < s; ++i2) {
      if (cd[i2])
        ++l[cd[i2] - 1];
    }
    var le = new u16(mb);
    for (i2 = 1; i2 < mb; ++i2) {
      le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
    }
    var co;
    if (r) {
      co = new u16(1 << mb);
      var rvb = 15 - mb;
      for (i2 = 0; i2 < s; ++i2) {
        if (cd[i2]) {
          var sv = i2 << 4 | cd[i2];
          var r_1 = mb - cd[i2];
          var v = le[cd[i2] - 1]++ << r_1;
          for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
            co[rev[v] >> rvb] = sv;
          }
        }
      }
    } else {
      co = new u16(s);
      for (i2 = 0; i2 < s; ++i2) {
        if (cd[i2]) {
          co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
        }
      }
    }
    return co;
  });
  var flt = new u8(288);
  for (i = 0; i < 144; ++i)
    flt[i] = 8;
  var i;
  for (i = 144; i < 256; ++i)
    flt[i] = 9;
  var i;
  for (i = 256; i < 280; ++i)
    flt[i] = 7;
  var i;
  for (i = 280; i < 288; ++i)
    flt[i] = 8;
  var i;
  var fdt = new u8(32);
  for (i = 0; i < 32; ++i)
    fdt[i] = 5;
  var i;
  var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
  var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
  var max = function(a) {
    var m = a[0];
    for (var i2 = 1; i2 < a.length; ++i2) {
      if (a[i2] > m)
        m = a[i2];
    }
    return m;
  };
  var bits = function(d, p, m) {
    var o = p / 8 | 0;
    return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
  };
  var bits16 = function(d, p) {
    var o = p / 8 | 0;
    return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
  };
  var shft = function(p) {
    return (p + 7) / 8 | 0;
  };
  var slc = function(v, s, e) {
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    return new u8(v.subarray(s, e));
  };
  var ec = [
    "unexpected EOF",
    "invalid block type",
    "invalid length/literal",
    "invalid distance",
    "stream finished",
    "no stream handler",
    ,
    // determined by compression function
    "no callback",
    "invalid UTF-8 data",
    "invalid extra field",
    "date not in range 1980-2099",
    "filename too long",
    "stream finishing",
    "invalid zip data",
    // determined by unknown compression method
    "comment too long"
  ];
  var err = function(ind, msg, nt) {
    var e = new Error(msg || ec[ind]);
    e.code = ind;
    if (Error.captureStackTrace)
      Error.captureStackTrace(e, err);
    if (!nt)
      throw e;
    return e;
  };
  var inflt = function(dat, st, buf, dict) {
    var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
    var noBuf = !buf, fst = st.i;
    var resize = noBuf || fst != 2;
    var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
    if (!sl || final && !lm)
      return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
    if (noBuf)
      buf = new u8(sl * 3);
    var cbuf = function(l2) {
      var bl = buf.length;
      if (l2 > bl) {
        var nbuf = new u8(Math.max(bl * 2, l2));
        nbuf.set(buf);
        buf = nbuf;
      }
    };
    do {
      if (!lm) {
        final = bits(dat, pos, 1);
        var type = bits(dat, pos + 1, 3);
        pos += 3;
        if (!type) {
          var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
          if (t > sl) {
            if (fst)
              err(0);
            break;
          }
          if (resize)
            cbuf(bt + l);
          buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
          st.b = bt += l, st.p = pos = t * 8, st.f = final;
          continue;
        } else if (type == 1)
          lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
        else if (type == 2) {
          var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
          var tl = hLit + bits(dat, pos + 5, 31) + 1;
          pos += 14;
          var ldt = new u8(tl);
          var clt = new u8(19);
          for (var i2 = 0; i2 < hcLen; ++i2) {
            clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
          }
          pos += hcLen * 3;
          var clb = max(clt), clbmsk = (1 << clb) - 1;
          var clm = hMap(clt, clb, 1);
          for (var i2 = 0; i2 < tl; ) {
            var r = clm[bits(dat, pos, clbmsk)];
            pos += r & 15;
            var s = r >> 4;
            if (s < 16) {
              ldt[i2++] = s;
            } else {
              var c = 0, n = 0;
              if (s == 16)
                n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
              else if (s == 17)
                n = 3 + bits(dat, pos, 7), pos += 3;
              else if (s == 18)
                n = 11 + bits(dat, pos, 127), pos += 7;
              while (n--)
                ldt[i2++] = c;
            }
          }
          var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
          lbt = max(lt);
          dbt = max(dt);
          lm = hMap(lt, lbt, 1);
          dm = hMap(dt, dbt, 1);
        } else
          err(1);
        if (pos > tbts) {
          if (fst)
            err(0);
          break;
        }
      }
      if (resize)
        cbuf(bt + 131072);
      var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
      var lpos = pos;
      for (; ; lpos = pos) {
        var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
        pos += c & 15;
        if (pos > tbts) {
          if (fst)
            err(0);
          break;
        }
        if (!c)
          err(2);
        if (sym < 256)
          buf[bt++] = sym;
        else if (sym == 256) {
          lpos = pos, lm = null;
          break;
        } else {
          var add = sym - 254;
          if (sym > 264) {
            var i2 = sym - 257, b = fleb[i2];
            add = bits(dat, pos, (1 << b) - 1) + fl[i2];
            pos += b;
          }
          var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
          if (!d)
            err(3);
          pos += d & 15;
          var dt = fd[dsym];
          if (dsym > 3) {
            var b = fdeb[dsym];
            dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
          }
          if (pos > tbts) {
            if (fst)
              err(0);
            break;
          }
          if (resize)
            cbuf(bt + 131072);
          var end = bt + add;
          if (bt < dt) {
            var shift = dl - dt, dend = Math.min(dt, end);
            if (shift + bt < 0)
              err(3);
            for (; bt < dend; ++bt)
              buf[bt] = dict[shift + bt];
          }
          for (; bt < end; ++bt)
            buf[bt] = buf[bt - dt];
        }
      }
      st.l = lm, st.p = lpos, st.b = bt, st.f = final;
      if (lm)
        final = 1, st.m = lbt, st.d = dm, st.n = dbt;
    } while (!final && (resize || bt < buf.length));
    return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
  };
  var et = /* @__PURE__ */ new u8(0);
  var b2 = function(d, b) {
    return d[b] | d[b + 1] << 8;
  };
  var b4 = function(d, b) {
    return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
  };
  var b8 = function(d, b) {
    return b4(d, b) + b4(d, b + 4) * 4294967296;
  };
  function inflateSync(data, opts) {
    return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
  }
  var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
  var tds = 0;
  try {
    td.decode(et, { stream: true });
    tds = 1;
  } catch (e) {
  }
  var dutf8 = function(d) {
    for (var r = "", i2 = 0; ; ) {
      var c = d[i2++];
      var eb = (c > 127) + (c > 223) + (c > 239);
      if (i2 + eb > d.length)
        return { s: r, r: slc(d, i2 - 1) };
      if (!eb)
        r += String.fromCharCode(c);
      else if (eb == 3) {
        c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
      } else if (eb & 1)
        r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
      else
        r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
    }
  };
  function strFromU8(dat, latin1) {
    if (latin1) {
      var r = "";
      for (var i2 = 0; i2 < dat.length; i2 += 16384)
        r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
      return r;
    } else if (td) {
      return td.decode(dat);
    } else {
      var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
      if (r.length)
        err(8);
      return s;
    }
  }
  var slzh = function(d, b) {
    return b + 30 + b2(d, b + 26) + b2(d, b + 28);
  };
  var dzs = function(d, u, c) {
    return u ? strFromU8(d) : c ? c(d) : strFromU8(d, true);
  };
  var rzd = function(e) {
    return new Date((e >> 25) + 1980, (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (e & 31) << 1);
  };
  var zh = function(d, b, c) {
    var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = dzs(d.subarray(b + 46, b + 46 + fnl), b2(d, b + 8) & 2048, c), es = b + 46 + fnl;
    var _a2 = z64hs(d, es, efl, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a2[0], su = _a2[1], off = _a2[2];
    return [b2(d, b + 10), rzd(b4(d, b + 12)), sc, su, fn, es + efl + b2(d, b + 32), b4(d, b + 38), off];
  };
  var z64hs = function(d, b, l, sc, su, off) {
    var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
    var nf = nsc + nsu + noff;
    if (nf) {
      for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
        if (b2(d, b) == 1) {
          return [
            nsc ? b8(d, b + 4 + 8 * nsu) : sc,
            nsu ? b8(d, b + 4) : su,
            noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
            1
          ];
        }
      }
    }
    return [sc, su, off, 0];
  };
  function unzipSync(data, opts) {
    var files = /* @__PURE__ */ Object.create(null);
    var l = data.length;
    var e = l - 22;
    for (; b4(data, e) != 101010256; --e) {
      if (e < 0 || l - e > 65558)
        err(13);
    }
    ;
    var c = b2(data, e + 8);
    var o = b4(data, e + 16);
    if (b4(data, e - 20) == 117853008) {
      var ze = b8(data, e - 12);
      if (b4(data, ze) == 101075792) {
        c = b4(data, ze + 32);
        o = b8(data, ze + 48);
      }
    }
    if (!c)
      return files;
    var fltr = opts && opts.filter;
    var fnd = opts && opts.filenameDecoder;
    for (var i2 = 0; i2 < c; ++i2) {
      var _a2 = zh(data, o, fnd), c_1 = _a2[0], mtm = _a2[1], sc = _a2[2], su = _a2[3], fn = _a2[4], no = _a2[5], ea = _a2[6], off = _a2[7], b = slzh(data, off);
      o = no;
      if (o > l || b + sc > l || c_1 == 8 && su > sc * 1032)
        err(13);
      if (!fltr || fltr({
        name: fn,
        compression: c_1,
        mtime: mtm,
        attrs: ea,
        size: sc,
        originalSize: su
      })) {
        if (!c_1)
          files[fn] = slc(data, b, b + sc);
        else if (c_1 == 8)
          files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
        else
          err(14, "unknown compression type " + c_1);
      }
    }
    return files;
  }

  // src/client/skill-upload.ts
  var MAX_ZIP_BYTES = 3 * 1024 * 1024;
  var MAX_ZIP_ENTRY_BYTES = 512 * 1024;
  var MAX_ZIP_UNPACKED_BYTES = 2 * 1024 * 1024;
  var MAX_ZIP_ENTRIES = 40;
  async function bytesOf(file) {
    return new Uint8Array(await file.arrayBuffer());
  }
  function normalizePath(input) {
    return input.replace(/\\/g, "/").replace(/^\.\//, "");
  }
  function ignoredFile(name) {
    const normalized = normalizePath(name);
    if (!normalized || normalized.endsWith("/")) return true;
    const parts = normalized.split("/");
    return parts.includes("__MACOSX") || parts.some((part) => part === ".DS_Store" || part === "Thumbs.db" || part === "desktop.ini");
  }
  function decodeText(bytes, name) {
    if (bytes.includes(0)) throw new Error(`Skill \u53EA\u652F\u6301 UTF-8 \u6587\u672C\uFF0C\u6587\u4EF6\u300C${name}\u300D\u4E0D\u662F\u6587\u672C\u6587\u4EF6\u3002`);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw new Error(`Skill \u6587\u4EF6\u300C${name}\u300D\u4E0D\u662F\u6709\u6548\u7684 UTF-8 \u6587\u672C\u3002`);
    }
  }
  async function skillFilesFromFolder(files) {
    const result = [];
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      const rawPath = String(file.webkitRelativePath || file.name || "");
      if (ignoredFile(rawPath)) continue;
      const path = normalizePath(rawPath);
      const bytes = await bytesOf(file);
      result.push({ path, content: decodeText(bytes, path) });
    }
    if (!result.length) throw new Error("\u6240\u9009\u6587\u4EF6\u5939\u91CC\u6CA1\u6709\u53EF\u5BFC\u5165\u7684 Skill \u6587\u672C\u6587\u4EF6\u3002");
    return result;
  }
  async function skillFilesFromZip(file) {
    if (file.size > MAX_ZIP_BYTES) throw new Error("Skill \u538B\u7F29\u5305\u4E0D\u80FD\u8D85\u8FC7 3 MB\u3002");
    const bytes = await bytesOf(file);
    let unpackedBytes = 0;
    let entries = 0;
    let files;
    try {
      files = unzipSync(bytes, {
        filter: (info) => {
          const name = normalizePath(info.name);
          if (ignoredFile(name)) return false;
          entries += 1;
          unpackedBytes += info.originalSize;
          if (entries > MAX_ZIP_ENTRIES) throw new Error("Skill \u538B\u7F29\u5305\u91CC\u7684\u6587\u4EF6\u8FC7\u591A\u3002");
          if (info.originalSize > MAX_ZIP_ENTRY_BYTES || unpackedBytes > MAX_ZIP_UNPACKED_BYTES) {
            throw new Error("Skill \u538B\u7F29\u5305\u89E3\u538B\u540E\u7684\u5185\u5BB9\u8FC7\u5927\u3002");
          }
          return true;
        }
      });
    } catch (error) {
      if (error instanceof Error && /^(Skill |无法读取)/.test(error.message)) throw error;
      throw new Error("\u65E0\u6CD5\u8BFB\u53D6\u8FD9\u4E2A ZIP\uFF0C\u8BF7\u786E\u8BA4\u5B83\u662F\u6709\u6548\u7684 Skill \u538B\u7F29\u5305\u3002");
    }
    const result = [];
    for (const [rawName, content] of Object.entries(files)) {
      const path = normalizePath(rawName);
      result.push({ path, content: decodeText(content, path) });
    }
    if (!result.length) throw new Error("\u538B\u7F29\u5305\u91CC\u6CA1\u6709\u53EF\u5BFC\u5165\u7684 Skill \u6587\u672C\u6587\u4EF6\u3002");
    return result;
  }

  // src/client/pages-studio.tsx
  var import_jsx_runtime3 = __toESM(require_jsx_runtime(), 1);
  function createStudioPages(React, core) {
    const { useState, useEffect, useRef } = React;
    const {
      Icon,
      Badge,
      RoleAvatar,
      Switch,
      PageHeading,
      Modal,
      Button,
      IconButton,
      Card,
      Field,
      FieldGroup,
      FormGrid,
      TextInput,
      TextArea,
      Select,
      FileInput,
      InlineError,
      InlineLoading,
      EmptyState,
      ConfirmDialog
    } = core;
    function skillFileGroups(files) {
      const groups = /* @__PURE__ */ new Map();
      for (const file of files) {
        const slash = file.path.indexOf("/");
        const group = slash < 0 ? "\u6839\u76EE\u5F55" : `${file.path.slice(0, slash)}/`;
        groups.set(group, [...groups.get(group) ?? [], file]);
      }
      return [...groups.entries()].map(([name, grouped]) => ({ name, files: grouped }));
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
    function RolesPage({ snapshot, runAction }) {
      const [editing, setEditing] = useState(void 0);
      const roles = snapshot.roles;
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page cs-rolesPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          PageHeading,
          {
            title: "Bot",
            description: "\u4E3A\u4E0D\u540C\u9886\u57DF\u8BBE\u5B9A\u534F\u4F5C\u65B9\u5F0F\u3001\u6A21\u578B\u4E0E Skill\u3002",
            actions: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "primary", icon: "plus", iconSize: 16, onClick: () => setEditing(null), children: "\u65B0\u5EFA Bot" })
          }
        ),
        roles.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-roleGrid", children: roles.map((role) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { className: "cs-roleCard", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-roleHead", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(RoleAvatar, { role, size: "role" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-roleTitle", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-roleName", children: role.name }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-roleBrief", title: role.description || role.instructions, children: role.description || role.instructions.split("\n")[0] || "\u8FD8\u6CA1\u6709\u7B80\u4ECB" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "div",
              {
                className: "cs-roleModel",
                title: role.model ? `${role.model.label} \xB7 ${role.model.provider}${role.model.reasoningLabel ? ` \xB7 ${role.model.reasoningLabel}` : ""}` : "\u5728 DSH \u4E2D\u4F7F\u7528\u9ED8\u8BA4\u6A21\u578B\u4E0E\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7",
                children: role.model ? `${role.model.label} \xB7 ${role.model.provider}${role.model.reasoningLabel ? ` \xB7 ${role.model.reasoningLabel}` : ""}` : "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B"
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            IconButton,
            {
              icon: "edit",
              iconSize: 15,
              label: `\u7F16\u8F91 ${role.name}`,
              title: "\u7F16\u8F91",
              className: "cs-roleEdit",
              onClick: () => setEditing(role)
            }
          )
        ] }) }, role.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { icon: "role", title: "\u8FD8\u6CA1\u6709 Bot" }),
        editing !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          RoleEditorModal,
          {
            role: editing,
            skills: snapshot.skills,
            executionCatalog: snapshot.executionCatalog,
            canDelete: roles.length > 1,
            onClose: () => setEditing(void 0),
            runAction
          },
          editing?.id ?? "new-role"
        ) : null
      ] });
    }
    function RoleEditorModal({ role, skills, executionCatalog, canDelete, onClose, runAction }) {
      const [name, setName] = useState(role?.name ?? "");
      const [description, setDescription] = useState(role?.description ?? "");
      const [instructions, setInstructions] = useState(role?.instructions ?? "");
      const [selectedSkills, setSelectedSkills] = useState(role?.skillIds ?? []);
      const [agentId, setAgentId] = useState(role?.execution?.agentId ?? "");
      const initialModel = role?.model ?? null;
      const [provider, setProvider] = useState(initialModel?.provider ?? "");
      const [model, setModel] = useState(initialModel?.model ?? "");
      const [reasoningEffort, setReasoningEffort] = useState(initialModel?.reasoningEffort ?? "");
      const [reasoningLabel, setReasoningLabel] = useState(initialModel?.reasoningLabel ?? "");
      const [catalog, setCatalog] = useState(null);
      const [catalogLoading, setCatalogLoading] = useState(true);
      const [working, setWorking] = useState(false);
      const environmentId = role?.execution?.environmentId ?? DSH_ENVIRONMENT_ID;
      const environments = executionEnvironments({ executionCatalog });
      const environment = environments.find((item) => item.id === environmentId) ?? environments[0];
      const agents = environment?.agents ?? [];
      const defaultAgent = agents.find((item) => item.id === environment?.defaultAgentId);
      useEffect(() => {
        let alive = true;
        (async () => {
          try {
            const response = runAction ? await runAction("model.catalog") : null;
            if (!alive) return;
            const raw = response?.result;
            setCatalog(raw && typeof raw.available === "boolean" && Array.isArray(raw.providers) ? raw : { available: false, providers: [], default: null, failures: Array.isArray(raw?.failures) ? raw.failures : [] });
          } catch {
            if (alive) setCatalog({ available: false, providers: [], default: null, failures: [] });
          } finally {
            if (alive) setCatalogLoading(false);
          }
        })();
        return () => {
          alive = false;
        };
      }, []);
      const groups = catalog?.providers ?? [];
      const activeGroup = provider ? groups.find((group) => group.id === provider) : void 0;
      const models = !provider ? [] : activeGroup?.models?.length ? activeGroup.models : initialModel?.provider === provider ? [{ id: initialModel.model, name: initialModel.label }] : [];
      const modelOptions = [...models];
      if (provider && model && !modelOptions.some((item) => item.id === model)) {
        modelOptions.push({
          id: model,
          name: initialModel?.provider === provider && initialModel?.model === model ? initialModel.label : model
        });
      }
      const activeModel = models.find((item) => item.id === model);
      const efforts = activeModel?.reasoning?.efforts ?? [];
      const defaultEffort = activeModel?.reasoning?.defaultEffort;
      const defaultEffortName = efforts.find((item) => item.id === defaultEffort)?.name;
      const selectedModelName = activeModel?.name ?? (initialModel?.provider === provider && initialModel?.model === model ? initialModel.label : model);
      const selectedEffortName = efforts.find((item) => item.id === reasoningEffort)?.name ?? reasoningLabel ?? reasoningEffort;
      const noCatalog = !catalogLoading && (!catalog?.available || !groups.length);
      function changeProvider(next) {
        setProvider(next);
        setReasoningEffort("");
        setReasoningLabel("");
        if (!next) {
          setModel("");
          return;
        }
        const group = groups.find((item) => item.id === next);
        const preferred = group?.models?.find((item) => next === catalog?.default?.provider && item.id === catalog?.default?.model) ?? group?.models?.[0];
        if (preferred) setModel(preferred.id);
        else if (initialModel?.provider === next) setModel(initialModel.model);
        else setModel("");
      }
      function changeModel(next) {
        setModel(next);
        setReasoningEffort("");
        setReasoningLabel("");
      }
      function toggleSkill(id) {
        setSelectedSkills((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
      }
      async function submit() {
        if (working || !name.trim() || !instructions.trim() || provider && !model) return;
        setWorking(true);
        const selectedModel = provider && model ? {
          provider,
          model,
          label: selectedModelName || model,
          ...reasoningEffort ? { reasoningEffort, reasoningLabel: selectedEffortName || reasoningEffort } : {}
        } : null;
        const payload = {
          name,
          description,
          instructions,
          skillIds: selectedSkills,
          execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: agentId || null },
          model: selectedModel
        };
        if (role) payload.roleId = role.id;
        const response = await runAction("role.save", payload, role ? "Bot \u8BBE\u5B9A\u5DF2\u66F4\u65B0\u3002" : "Bot \u5DF2\u521B\u5EFA\u3002");
        if (response) onClose();
        else setWorking(false);
      }
      async function remove() {
        setWorking(true);
        const response = await runAction("role.delete", { roleId: role.id }, "Bot \u5DF2\u5220\u9664\u3002");
        if (response) onClose();
        else setWorking(false);
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: role ? `\u7F16\u8F91 Bot \xB7 ${role.name}` : "\u65B0\u5EFA Bot",
          onClose,
          onSubmit: submit,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            role ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Button,
              {
                variant: "danger",
                icon: "trash",
                iconSize: 14,
                style: { marginRight: "auto" },
                onClick: remove,
                disabled: working || !canDelete,
                title: !canDelete ? "\u81F3\u5C11\u4FDD\u7559\u4E00\u4E2A Bot" : "\u5220\u9664\u8FD9\u4E2A Bot",
                children: "\u5220\u9664 Bot"
              }
            ) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Button,
              {
                type: "submit",
                variant: "primary",
                icon: "check",
                loading: working,
                loadingLabel: "\u6B63\u5728\u4FDD\u5B58\u2026",
                disabled: working || !name.trim() || !instructions.trim() || Boolean(provider) && !model,
                children: "\u4FDD\u5B58"
              }
            )
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(FormGrid, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u540D\u79F0", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(TextInput, { value: name, onChange: (event) => setName(event.target.value), placeholder: "\u4F8B\u5982\uFF1A\u5927\u6A21\u578B\u7814\u7A76", "aria-label": "Bot \u540D\u79F0" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u7B80\u4ECB", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(TextInput, { value: description, onChange: (event) => setDescription(event.target.value), placeholder: "\u4E00\u53E5\u8BDD\u7B80\u4ECB", "aria-label": "\u9886\u57DF\u7B80\u4ECB" }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u8BBE\u5B9A", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              TextArea,
              {
                value: instructions,
                onChange: (event) => setInstructions(event.target.value),
                placeholder: "\u8FD9\u4E2A Bot \u7684\u4E13\u957F\u3001\u5224\u65AD\u65B9\u5F0F\u4E0E\u8FB9\u754C",
                "aria-label": "\u9886\u57DF\u8BBE\u5B9A",
                style: { minHeight: 170 }
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "Agent", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Select, { value: agentId, "aria-label": "Bot Agent", onChange: (event) => setAgentId(event.target.value), children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: defaultAgent ? `\u9ED8\u8BA4 Agent \xB7 ${defaultAgent.name}` : "\u9ED8\u8BA4 Agent" }),
              agents.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: item.id, disabled: Boolean(item.broken), children: [
                item.name,
                item.broken ? " \xB7 \u4E0D\u53EF\u7528" : ""
              ] }, item.id)),
              agentId && !agents.some((item) => item.id === agentId) ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: agentId, children: [
                agentId,
                "\uFF08\u5F53\u524D\u914D\u7F6E\uFF09"
              ] }) : null
            ] }) }),
            !environment?.available || environment?.message ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: environment?.message ?? "\u5F53\u524D DSH Agent \u76EE\u5F55\u4E0D\u53EF\u7528\u3002" }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(FormGrid, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u6A21\u578B\u670D\u52A1", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                Select,
                {
                  value: provider,
                  "aria-label": "Bot \u6A21\u578B\u670D\u52A1",
                  onChange: (event) => changeProvider(event.target.value),
                  disabled: working,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B" }),
                    groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: group.id, children: group.name }, group.id)),
                    provider && !groups.some((group) => group.id === provider) ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: provider, children: [
                      provider,
                      "\uFF08\u5F53\u524D\u914D\u7F6E\uFF09"
                    ] }) : null
                  ]
                }
              ) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u6A21\u578B", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                Select,
                {
                  value: model,
                  "aria-label": "Bot \u6A21\u578B",
                  onChange: (event) => changeModel(event.target.value),
                  disabled: working || !provider,
                  children: [
                    !provider ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: "\u8DDF\u968F DSH \u9ED8\u8BA4" }) : null,
                    provider && !modelOptions.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: "\u6CA1\u6709\u53EF\u7528\u6A21\u578B" }) : null,
                    modelOptions.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: item.id, children: item.name }, item.id))
                  ]
                }
              ) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u63A8\u7406\u7B49\u7EA7", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              Select,
              {
                value: reasoningEffort,
                "aria-label": "Bot \u63A8\u7406\u7B49\u7EA7",
                onChange: (event) => {
                  const next = event.target.value;
                  setReasoningEffort(next);
                  setReasoningLabel(efforts.find((item) => item.id === next)?.name ?? next);
                },
                disabled: working || !provider || !model || !efforts.length && !reasoningEffort,
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: defaultEffortName ? `\u6A21\u578B\u9ED8\u8BA4 \xB7 ${defaultEffortName}` : "\u6A21\u578B\u9ED8\u8BA4" }),
                  efforts.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: item.id, children: [
                    item.name,
                    item.id === defaultEffort ? "\uFF08\u9ED8\u8BA4\uFF09" : ""
                  ] }, item.id)),
                  reasoningEffort && !efforts.some((item) => item.id === reasoningEffort) ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: reasoningEffort, children: [
                    reasoningLabel || reasoningEffort,
                    "\uFF08\u5F53\u524D\u914D\u7F6E\uFF09"
                  ] }) : null
                ]
              }
            ) }),
            catalogLoading ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(InlineLoading, { label: "\u8BFB\u53D6\u6A21\u578B\u76EE\u5F55\u2026" }) : null,
            noCatalog ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-flowScope", children: [
              catalog?.available ? "DSH \u5F53\u524D\u6CA1\u6709\u53EF\u7528\u6A21\u578B\u3002" : "\u65E0\u6CD5\u8BFB\u53D6 DSH \u6A21\u578B\u76EE\u5F55\u3002",
              catalog?.failures?.[0] ? ` ${catalog.failures[0].name}\uFF1A${catalog.failures[0].message}` : "",
              "\u53EF\u4FDD\u5B58\u5F53\u524D\u914D\u7F6E\u6216\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B\u3002"
            ] }) : null,
            !catalogLoading && provider && model && !efforts.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: "\u5F53\u524D\u6A21\u578B\u672A\u63D0\u4F9B\u53EF\u9009\u63A8\u7406\u7B49\u7EA7\uFF0C\u4F7F\u7528\u6A21\u578B\u9ED8\u8BA4\u7B49\u7EA7\u3002" }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: provider ? "\u8FD9\u4E2A Bot \u751F\u6210\u4EFB\u52A1\u4E66\u548C\u6267\u884C\u4F1A\u8BDD\u65F6\u90FD\u4F7F\u7528\u8FD9\u91CC\u7684\u6A21\u578B\u4E0E\u63A8\u7406\u7B49\u7EA7\uFF1B\u4FEE\u6539\u4ECE\u4E0B\u6B21\u4F1A\u8BDD\u751F\u6548\u3002" : "\u8FD9\u4E2A Bot \u7684\u4EFB\u52A1\u4E66\u548C\u6267\u884C\u4F1A\u8BDD\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B\u4E0E\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7\uFF1B\u53EF\u5728\u4E0A\u9762\u9009\u62E9\u81EA\u5DF1\u7684\u6A21\u578B\u4E0E\u63A8\u7406\u7B49\u7EA7\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(FieldGroup, { label: "Skill", children: skills.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-skillPicker", children: skills.map((skill) => {
              const active = selectedSkills.includes(skill.id);
              const draftChanged = isSkillDraftChanged(skill);
              return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "label",
                {
                  className: `cs-skillPick${active ? " cs-skillPick--active" : ""}`,
                  style: { "--cs-tone": skill.color },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { type: "checkbox", checked: active, onChange: () => toggleSkill(skill.id) }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillPickBody", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillPickHead", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-skillPickName", children: skill.name }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillPickVersion", children: [
                          "v",
                          skill.stableVersion,
                          " stable"
                        ] }),
                        draftChanged ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-skillPickDraft", children: "\u8349\u7A3F\u5F85\u53D1\u5E03" }) : null
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-skillPickDesc", children: skill.description }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillPickMeta", children: [
                        skill.category,
                        " \xB7 ",
                        stableFilesOf(skill).length,
                        " \u4E2A\u6587\u4EF6"
                      ] })
                    ] })
                  ]
                },
                skill.id
              );
            }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-flowScope", children: "\u8FD8\u6CA1\u6709 Skill" }) })
          ]
        }
      );
    }
    function SkillUploadModal({ onClose, runAction, onUploaded }) {
      const zipRef = useRef(null);
      const folderRef = useRef(null);
      const [working, setWorking] = useState(false);
      const [error, setError] = useState("");
      async function importFiles(selected, kind) {
        if (working || !selected.length) return;
        setError("");
        setWorking(true);
        try {
          const files = kind === "zip" ? await skillFilesFromZip(selected[0]) : await skillFilesFromFolder(selected);
          const response = await runAction("skill.upload", { files }, "Skill \u5DF2\u4E0A\u4F20\uFF0C\u6821\u9A8C\u901A\u8FC7\u5E76\u5DF2\u53EF\u76F4\u63A5\u4F7F\u7528\u3002");
          if (!response) {
            setError("\u672A\u901A\u8FC7\u6821\u9A8C\uFF0C\u8BF7\u6839\u636E\u63D0\u793A\u4FEE\u6B63\u540E\u91CD\u8BD5\u3002");
            return;
          }
          const skillId = response?.result?.skillId;
          onUploaded(typeof skillId === "string" ? skillId : void 0);
          onClose();
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : "\u8BFB\u53D6 Skill \u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002");
        } finally {
          setWorking(false);
        }
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: "\u4E0A\u4F20 Skill",
          onClose,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "cs-uploadHint", children: "ZIP \u6216\u6587\u4EF6\u5939\uFF0C\u6839\u76EE\u5F55\u5305\u542B SKILL.md\uFF1B\u6821\u9A8C\u901A\u8FC7\u540E\u76F4\u63A5\u53EF\u7528\u3002" }),
            error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(InlineError, { children: error }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-uploadChoices", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "button",
                {
                  type: "button",
                  className: "cs-uploadChoice",
                  onClick: () => zipRef.current?.click(),
                  disabled: working,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-uploadChoiceIcon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "upload", size: 18 }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-uploadChoiceText", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-uploadChoiceTitle", children: "\u9009\u62E9 ZIP" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-uploadChoiceMeta", children: ".zip" })
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "button",
                {
                  type: "button",
                  className: "cs-uploadChoice",
                  onClick: () => folderRef.current?.click(),
                  disabled: working,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-uploadChoiceIcon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "folder", size: 18 }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-uploadChoiceText", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-uploadChoiceTitle", children: "\u9009\u62E9\u6587\u4EF6\u5939" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-uploadChoiceMeta", children: "\u542B SKILL.md \u7684\u76EE\u5F55" })
                    ] })
                  ]
                }
              )
            ] }),
            working ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(InlineLoading, { label: "\u6B63\u5728\u6821\u9A8C\u2026" }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              FileInput,
              {
                inputRef: zipRef,
                type: "file",
                accept: ".zip,application/zip",
                label: "\u9009\u62E9 Skill ZIP \u6587\u4EF6",
                disabled: working,
                onChange: (event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  void importFiles(files, "zip");
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              FileInput,
              {
                inputRef: folderRef,
                type: "file",
                multiple: true,
                label: "\u9009\u62E9 Skill \u6587\u4EF6\u5939",
                disabled: working,
                onChange: (event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  void importFiles(files, "folder");
                },
                ...{ webkitdirectory: "", directory: "" }
              }
            )
          ]
        }
      );
    }
    function SkillsPage({ snapshot, runAction, onOpenSession }) {
      const skills = snapshot.skills;
      const roles = snapshot.roles;
      const [selectedId, setSelectedId] = useState(skills[0]?.id ?? null);
      const [compareTarget, setCompareTarget] = useState(null);
      const [deleteTarget, setDeleteTarget] = useState(null);
      const [authoring, setAuthoring] = useState(false);
      const [uploadOpen, setUploadOpen] = useState(false);
      const [previewPath, setPreviewPath] = useState("SKILL.md");
      const selected = skills.find((skill) => skill.id === selectedId) ?? skills[0] ?? null;
      async function startAuthoring(skill) {
        setAuthoring(true);
        const response = await runAction("skill.authoring.start", skill ? { skillId: skill.id } : {});
        setAuthoring(false);
        const sessionId = response?.result?.sessionId;
        if (typeof sessionId === "string") await onOpenSession(sessionId);
      }
      async function publish(skill) {
        const response = await runAction("skill.publish", { skillId: skill.id, note: "\u4ECE\u96D5\u9F99\u9601\u53D1\u5E03" }, "\u5DF2\u53D1\u5E03\u4E3A\u65B0\u7684 stable \u7248\u672C\u3002");
        if (response) setCompareTarget(null);
      }
      async function rollback(skill) {
        await runAction("skill.rollback", { skillId: skill.id }, "\u5DF2\u56DE\u6EDA\u5230\u4E0A\u4E00\u7A33\u5B9A\u7248\u672C\u3002");
      }
      async function remove(skill) {
        const response = await runAction("skill.delete", { skillId: skill.id }, "Skill \u5DF2\u5220\u9664\u3002");
        if (response) {
          setDeleteTarget(null);
          setSelectedId(null);
        }
      }
      const pageActions = /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Button,
          {
            icon: "upload",
            iconSize: 15,
            onClick: () => setUploadOpen(true),
            disabled: !runAction,
            title: "\u4E0A\u4F20 ZIP \u6216 Skill \u6587\u4EF6\u5939\uFF0C\u6821\u9A8C\u901A\u8FC7\u540E\u76F4\u63A5\u53EF\u7528",
            children: "\u4E0A\u4F20 Skill"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Button,
          {
            variant: "primary",
            icon: "plus",
            iconSize: 16,
            onClick: () => {
              void startAuthoring();
            },
            loading: authoring,
            loadingLabel: "\u6B63\u5728\u542F\u52A8\u4F1A\u8BDD\u2026",
            disabled: authoring,
            title: "\u901A\u8FC7\u548C Agent \u5BF9\u8BDD\u521B\u5EFA\u4E00\u4E2A\u65B0 Skill",
            children: "\u65B0\u5EFA Skill"
          }
        )
      ] });
      if (!selected) {
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page cs-skillPage", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PageHeading, { title: "Skill", description: "\u53EA\u8BFB\u67E5\u770B\u53EF\u590D\u7528\u7684\u65B9\u6CD5\u6587\u4EF6\u5939\uFF1BAgent \u521B\u4F5C\u4E0E A/B \u4F7F\u7528 DSH \u9ED8\u8BA4\u6A21\u578B\u3002", actions: pageActions }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { icon: "skill", title: "\u8FD8\u6CA1\u6709 Skill" }),
          uploadOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            SkillUploadModal,
            {
              onClose: () => setUploadOpen(false),
              runAction,
              onUploaded: (skillId) => {
                if (skillId) {
                  setSelectedId(skillId);
                  setPreviewPath("SKILL.md");
                }
              }
            }
          ) : null
        ] });
      }
      const draftChanged = isSkillDraftChanged(selected);
      const bound = roles.find((role) => role.skillIds.includes(selected.id));
      const canCompare = selected.versions.length > 1 || draftChanged;
      const draftFiles = selected.draftFiles ?? [];
      const activePath = draftFiles.some((file) => file.path === previewPath) ? previewPath : "SKILL.md";
      const activeFile = draftFiles.find((file) => file.path === activePath);
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page cs-skillPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PageHeading, { title: "Skill", description: "\u53EA\u8BFB\u67E5\u770B\u53EF\u590D\u7528\u7684\u65B9\u6CD5\u6587\u4EF6\u5939\uFF1BAgent \u521B\u4F5C\u4E0E A/B \u4F7F\u7528 DSH \u9ED8\u8BA4\u6A21\u578B\u3002", actions: pageActions }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-skillLayout", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("aside", { className: "cs-skillList", "aria-label": "Skill \u5217\u8868", children: skills.map((skill) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "button",
            {
              type: "button",
              className: `cs-skillItem${selected.id === skill.id ? " cs-skillItem--active" : ""}`,
              onClick: () => {
                setSelectedId(skill.id);
                setPreviewPath("SKILL.md");
              },
              "aria-pressed": selected.id === skill.id,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-skillIcon", style: { "--cs-tone": skill.color }, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: skill.icon, size: 16 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-skillInfo", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillName", children: [
                  skill.name,
                  isSkillDraftChanged(skill) ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-skillDirty", title: "\u6709\u672A\u53D1\u5E03\u7684\u8349\u7A3F\u6539\u52A8" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-srOnly", children: "\u6709\u672A\u53D1\u5E03\u7684\u8349\u7A3F\u6539\u52A8" })
                  ] }) : null
                ] }) })
              ]
            },
            skill.id
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Card, { as: "section", className: "cs-card", "aria-label": "Skill \u8BE6\u60C5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-editorHeader", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-editorTitle", children: selected.name }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-skillSummary", children: selected.description || "\u8FD8\u6CA1\u6709\u8BF4\u660E" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-editorMeta", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: draftChanged ? "neutral" : "success", children: [
                    "v",
                    selected.stableVersion,
                    " stable"
                  ] }),
                  draftChanged ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warning", children: "\u8349\u7A3F\u5F85\u53D1\u5E03" }) : null
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-editorActions", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  Button,
                  {
                    variant: "primary",
                    size: "sm",
                    icon: "sparkle",
                    iconSize: 13,
                    onClick: () => {
                      void startAuthoring(selected);
                    },
                    loading: authoring,
                    loadingLabel: "\u6B63\u5728\u542F\u52A8\u4F1A\u8BDD\u2026",
                    disabled: authoring,
                    title: "\u6253\u5F00\u4E00\u6761 DSH \u4F1A\u8BDD\uFF0C\u548C Agent \u4E00\u8D77\u8FED\u4EE3\u8FD9\u4E2A Skill",
                    children: "\u548C Agent \u8FED\u4EE3"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  Button,
                  {
                    size: "sm",
                    icon: "play",
                    iconSize: 13,
                    onClick: () => setCompareTarget(selected),
                    disabled: !canCompare,
                    "aria-label": "A/B \u8C03\u8BD5",
                    title: !canCompare ? "\u5148\u8BA9 Agent \u8FED\u4EE3\u51FA\u8349\u7A3F\uFF0C\u6216\u53D1\u5E03\u7B2C\u4E8C\u4E2A\u7248\u672C" : "\u7528\u771F\u5B9E DSH Agent Session \u505A A/B \u8C03\u8BD5",
                    children: "A/B"
                  }
                ),
                draftChanged ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  Button,
                  {
                    size: "sm",
                    icon: "shield",
                    iconSize: 13,
                    onClick: () => {
                      void publish(selected);
                    },
                    "aria-label": "\u53D1\u5E03 stable",
                    title: "\u5C06\u5F53\u524D\u8349\u7A3F\u53D1\u5E03\u4E3A\u65B0\u7684 stable \u7248\u672C",
                    children: "\u53D1\u5E03"
                  }
                ) : null,
                selected.stableHistory.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  Button,
                  {
                    size: "sm",
                    icon: "refresh",
                    iconSize: 13,
                    onClick: () => {
                      void rollback(selected);
                    },
                    "aria-label": "\u56DE\u6EDA\u4E0A\u4E00\u7248",
                    title: "\u56DE\u6EDA\u5230\u4E0A\u4E00\u7A33\u5B9A\u7248\u672C",
                    children: "\u56DE\u6EDA"
                  }
                ) : null,
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  IconButton,
                  {
                    icon: "trash",
                    label: "\u5220\u9664 Skill",
                    tone: "danger",
                    onClick: () => setDeleteTarget(selected),
                    disabled: Boolean(bound),
                    title: bound ? `\u4ECD\u88AB Bot\u300C${bound.name}\u300D\u4F7F\u7528\uFF0C\u5148\u5728 Bot \u9875\u89E3\u7ED1` : "\u5220\u9664\u8FD9\u4E2A Skill"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-skillContentHead", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "cs-sectionLabel", children: draftChanged ? "\u8349\u7A3F" : "\u6587\u4EF6" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-skillFolder", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("nav", { className: "cs-skillTree", "aria-label": "Skill \u6587\u4EF6", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-skillRoot", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "folder", size: 15 }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillRootName", children: [
                    selected.slug,
                    "/"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "cs-skillRootCount", children: [
                    draftFiles.length,
                    " \u4E2A\u6587\u4EF6"
                  ] })
                ] }),
                skillFileGroups(draftFiles).map((group) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-skillGroup", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-skillGroupName", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: group.name === "\u6839\u76EE\u5F55" ? "file" : "folder", size: 13 }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: group.name === "\u6839\u76EE\u5F55" ? "\u6839\u76EE\u5F55" : group.name })
                  ] }),
                  group.files.map((file) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                    "button",
                    {
                      type: "button",
                      className: `cs-skillFileButton${file.path === activePath ? " cs-skillFileButton--active" : ""}`,
                      "aria-label": `\u67E5\u770B\u6587\u4EF6 ${file.path}`,
                      "aria-pressed": file.path === activePath,
                      title: file.path,
                      onClick: () => setPreviewPath(file.path),
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "file", size: 13 }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: group.name === "\u6839\u76EE\u5F55" ? file.path : file.path.slice(group.name.length) })
                      ]
                    },
                    file.path
                  ))
                ] }, group.name))
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-skillFilePane", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-skillFilePath", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "file", size: 13 }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                    selected.slug,
                    "/",
                    activePath
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("pre", { className: "cs-skillReadonly", "aria-label": `Skill \u6587\u4EF6 ${activePath}`, children: activeFile?.content ?? "\uFF08\u7A7A\uFF09" })
              ] })
            ] })
          ] })
        ] }),
        compareTarget ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          SkillCompareModal,
          {
            skill: compareTarget,
            onClose: () => setCompareTarget(null),
            runAction
          },
          compareTarget.id
        ) : null,
        deleteTarget ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          ConfirmDialog,
          {
            title: `\u5220\u9664 Skill \xB7 ${deleteTarget.name}`,
            message: "\u5220\u9664\u540E\u4E0D\u80FD\u6062\u590D\u3002",
            onCancel: () => setDeleteTarget(null),
            onConfirm: () => {
              void remove(deleteTarget);
            }
          }
        ) : null,
        uploadOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          SkillUploadModal,
          {
            onClose: () => setUploadOpen(false),
            runAction,
            onUploaded: (skillId) => {
              if (skillId) {
                setSelectedId(skillId);
                setPreviewPath("SKILL.md");
              }
            }
          }
        ) : null
      ] });
    }
    function SkillCompareModal({ skill, onClose, runAction }) {
      const versions = [...skill.versions].sort((a, b) => b.version - a.version);
      const draftDiffers = isSkillDraftChanged(skill);
      const fallbackB = draftDiffers ? "draft" : versions.find((version) => version.version !== skill.stableVersion)?.version ?? "draft";
      const [testInput, setTestInput] = useState("");
      const [versionA, setVersionA] = useState(String(skill.stableVersion));
      const [versionB, setVersionB] = useState(String(fallbackB));
      const [judge, setJudge] = useState(true);
      const [criteria, setCriteria] = useState("");
      const [result, setResult] = useState(null);
      const [working, setWorking] = useState(false);
      const sameCandidate = versionA === versionB;
      const optionLabel = (version) => `v${version.version}${version.version === skill.stableVersion ? " stable" : ""}`;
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
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-compareOutput", "aria-label": `${side} \u8F93\u51FA`, children: candidate.output })
        ] });
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: `A/B \xB7 ${skill.name}`,
          onClose,
          onSubmit: runCompare,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: onClose, disabled: working, children: "\u5173\u95ED" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Button,
              {
                type: "submit",
                variant: "primary",
                icon: "play",
                iconSize: 14,
                loading: working,
                loadingLabel: judge ? "\u6B63\u5728\u8FD0\u884C A/B \u4E0E\u8BC4\u5BA1\u2026" : "\u6B63\u5728\u8FD0\u884C A/B\u2026",
                disabled: working || !testInput.trim() || sameCandidate,
                children: result ? "\u91CD\u65B0\u5BF9\u6BD4" : "\u5F00\u59CB\u5BF9\u6BD4"
              }
            )
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(FormGrid, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "A", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Select, { value: versionA, "aria-label": "A \u7248\u672C", onChange: (event) => {
                setVersionA(event.target.value);
                setResult(null);
              }, children: [
                versions.map((version) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: String(version.version), children: optionLabel(version) }, version.version)),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "draft", children: "\u8349\u7A3F" })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "B", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Select, { value: versionB, "aria-label": "B \u7248\u672C", onChange: (event) => {
                setVersionB(event.target.value);
                setResult(null);
              }, children: [
                versions.map((version) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: String(version.version), children: optionLabel(version) }, version.version)),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "draft", children: "\u8349\u7A3F" })
              ] }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u4EFB\u52A1", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              TextArea,
              {
                value: testInput,
                onChange: (event) => setTestInput(event.target.value),
                "aria-label": "A/B \u6D4B\u8BD5\u4EFB\u52A1",
                placeholder: "\u63CF\u8FF0\u4E00\u4E2A\u5177\u4F53\u4EFB\u52A1",
                style: { minHeight: 96 }
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-compareControls", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Switch, { checked: judge, onChange: (next) => {
                setJudge(next);
                setResult(null);
              }, label: "DSH \u8BC4\u5BA1" }),
              judge ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                TextInput,
                {
                  className: "cs-compareCriteria",
                  value: criteria,
                  onChange: (event) => setCriteria(event.target.value),
                  "aria-label": "\u8BC4\u5BA1\u6807\u51C6",
                  placeholder: "\u8BC4\u5BA1\u6807\u51C6\uFF08\u53EF\u9009\uFF09"
                }
              ) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-compareHint", children: "A/B \u4E0E DSH \u8BC4\u5BA1\u4F7F\u7528 DSH \u9ED8\u8BA4\u6A21\u578B\u4E0E\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7\u3002" }),
            sameCandidate ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-compareHint", children: "A\u3001B \u4E0D\u80FD\u76F8\u540C\u3002" }) : null,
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
        const response = await runAction("channel.save", payload, editing ? "\u5E73\u53F0\u89C4\u5219\u4E0A\u4E0B\u6587\u5DF2\u66F4\u65B0\u3002" : "\u5E73\u53F0\u5DF2\u521B\u5EFA\u3002");
        if (response) onClose();
        else setWorking(false);
      }
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Modal,
        {
          title: editing ? `\u7F16\u8F91\u5E73\u53F0 \xB7 ${channel.name}` : "\u65B0\u5EFA\u5E73\u53F0",
          onClose,
          onSubmit: submit,
          wide: true,
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Button,
              {
                type: "submit",
                variant: "primary",
                icon: "check",
                iconSize: 15,
                loading: working,
                loadingLabel: "\u6B63\u5728\u4FDD\u5B58\u2026",
                disabled: working || !name.trim() || !platform.trim() || !format.trim() || !context.trim(),
                children: editing ? "\u4FDD\u5B58" : "\u521B\u5EFA"
              }
            )
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(FormGrid, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u540D\u79F0", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(TextInput, { value: name, onChange: (event) => setName(event.target.value), "aria-label": "\u5E73\u53F0\u540D\u79F0", placeholder: "\u4F8B\u5982\uFF1A\u5C0F\u7EA2\u4E66\u56FE\u6587" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u6240\u5C5E\u5E73\u53F0", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(TextInput, { value: platform, onChange: (event) => setPlatform(event.target.value), "aria-label": "\u6240\u5C5E\u5E73\u53F0", placeholder: "\u4F8B\u5982\uFF1A\u5C0F\u7EA2\u4E66" }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u5F62\u5F0F", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(TextInput, { value: format, onChange: (event) => setFormat(event.target.value), "aria-label": "\u4EA7\u7269\u5F62\u6001", placeholder: "\u4F8B\u5982\uFF1A\u56FE\u6587\u7B14\u8BB0\u3001\u77ED\u5E16\u4E32\u3001\u89C6\u9891\u811A\u672C" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "\u8BF4\u660E", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              TextArea,
              {
                className: "cs-channelContextInput",
                value: context,
                onChange: (event) => setContext(event.target.value),
                "aria-label": "\u5E73\u53F0\u89C4\u5219\u4E0A\u4E0B\u6587",
                placeholder: "\u63CF\u8FF0\u8BFB\u8005\u3001\u8868\u8FBE\u65B9\u5F0F\u4E0E\u4EA4\u4ED8\u8981\u6C42",
                style: { minHeight: 190 }
              }
            ) })
          ]
        }
      );
    }
    function PlatformsPage({ snapshot, runAction }) {
      const channels = snapshot.channels ?? [];
      const [editingChannel, setEditingChannel] = useState(void 0);
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "cs-page cs-platformsPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          PageHeading,
          {
            title: "\u5E73\u53F0",
            description: "\u8BB0\u4E0B\u6BCF\u4E2A\u5E73\u53F0\u7684\u8BFB\u8005\u3001\u8BED\u6C14\u4E0E\u4EA4\u4ED8\u4E60\u60EF\u3002",
            actions: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Button,
              {
                variant: "primary",
                icon: "plus",
                iconSize: 16,
                onClick: () => setEditingChannel(null),
                disabled: !runAction,
                "aria-label": "\u65B0\u5EFA\u5E73\u53F0",
                children: "\u65B0\u5EFA\u5E73\u53F0"
              }
            )
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("section", { className: "cs-capSection", "aria-label": "\u5E73\u53F0\u5217\u8868", children: channels.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "cs-channelGrid", children: channels.map((channel) => {
          const canDelete = channels.length > 1 && Boolean(runAction);
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Card, { className: "cs-channelCard", style: { "--cs-tone": channel.color }, children: [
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
                  IconButton,
                  {
                    icon: "edit",
                    label: `\u7F16\u8F91\u5E73\u53F0 ${channel.name}`,
                    title: "\u7F16\u8F91\u5E73\u53F0",
                    onClick: () => setEditingChannel(channel),
                    disabled: !runAction
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  IconButton,
                  {
                    icon: "trash",
                    label: `\u5220\u9664\u5E73\u53F0 ${channel.name}`,
                    title: channels.length <= 1 ? "\u81F3\u5C11\u4FDD\u7559\u4E00\u4E2A\u5E73\u53F0" : "\u5220\u9664\u5E73\u53F0",
                    tone: "danger",
                    onClick: async () => {
                      await runAction("channel.delete", { channelId: channel.id }, "\u5E73\u53F0\u5DF2\u5220\u9664\u3002");
                    },
                    disabled: !canDelete
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "cs-channelContext", title: channel.context, children: channel.context })
          ] }, channel.id);
        }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { title: "\u8FD8\u6CA1\u6709\u5E73\u53F0" }) }),
        editingChannel !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          ChannelEditorModal,
          {
            channel: editingChannel,
            onClose: () => setEditingChannel(void 0),
            runAction
          },
          editingChannel?.id ?? "new-channel"
        ) : null
      ] });
    }
    return {
      RolesPage,
      SkillsPage,
      PlatformsPage,
      RoleEditorModal,
      SkillUploadModal,
      SkillCompareModal,
      ChannelEditorModal,
      ConfirmDialog
    };
  }

  // src/client/pages-main.tsx
  var import_jsx_runtime4 = __toESM(require_jsx_runtime(), 1);
  var JOB_STATUS = {
    running: "\u8FDB\u884C\u4E2D",
    waiting: "\u7B49\u5F85\u56DE\u590D",
    awaiting_confirmation: "\u5F85\u786E\u8BA4",
    completed: "\u5DF2\u5B8C\u6210",
    failed: "\u5931\u8D25",
    interrupted: "\u5DF2\u4E2D\u65AD"
  };
  var JOB_KIND = {
    brief: "\u4EFB\u52A1\u4E66",
    execution: "\u6267\u884C",
    skill_authoring: "\u65B0\u5EFA Skill",
    skill_iteration: "\u8FED\u4EE3 Skill",
    skill_compare: "A/B \u5BF9\u6BD4"
  };
  var KIND_LABEL = { preference: "\u504F\u597D", decision: "\u51B3\u7B56", fact: "\u4E8B\u5B9E" };
  var SCOPE_LABEL = { global: "\u5168\u5C40", bot: "Bot", skill: "Skill", project: "\u9879\u76EE" };
  var FORMED_BY_LABEL = { user: "\u7528\u6237\u6DFB\u52A0", main_bot: "\u4E3B Bot", host_decision: "\u5DF2\u786E\u8BA4\u51B3\u7B56", import: "\u5BFC\u5165" };
  function formatTime(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  }
  function createMainPages(React, core) {
    const { useState, useEffect } = React;
    const {
      Icon,
      Button,
      Badge,
      Card,
      PageHeading,
      SectionHeader,
      EmptyState,
      Notice,
      Field,
      TextInput,
      TextArea,
      Select,
      Switch,
      Modal,
      ConfirmDialog,
      InlineError,
      InlineLoading
    } = core;
    function statusTone(status) {
      if (status === "completed") return "success";
      if (status === "failed" || status === "interrupted") return "danger";
      if (status === "awaiting_confirmation" || status === "waiting") return "warning";
      return "neutral";
    }
    function MainModelModal({ mainBot, onClose, runAction }) {
      const initial = mainBot?.model ?? null;
      const [provider, setProvider] = useState(initial?.provider ?? "");
      const [model, setModel] = useState(initial?.model ?? "");
      const [reasoningEffort, setReasoningEffort] = useState(initial?.reasoningEffort ?? "");
      const [reasoningLabel, setReasoningLabel] = useState(initial?.reasoningLabel ?? "");
      const [catalog, setCatalog] = useState(null);
      const [loading, setLoading] = useState(true);
      const [working, setWorking] = useState(false);
      useEffect(() => {
        let alive = true;
        (async () => {
          const response = await runAction("model.catalog");
          if (!alive) return;
          const raw = response?.result;
          setCatalog(raw && typeof raw.available === "boolean" && Array.isArray(raw.providers) ? raw : { available: false, providers: [], default: null, failures: [] });
          setLoading(false);
        })();
        return () => {
          alive = false;
        };
      }, []);
      const groups = catalog?.providers ?? [];
      const activeGroup = provider ? groups.find((item) => item.id === provider) : void 0;
      const models = !provider ? [] : activeGroup?.models?.length ? activeGroup.models : initial?.provider === provider ? [{ id: initial.model, name: initial.label }] : [];
      const modelOptions = [...models];
      if (provider && model && !modelOptions.some((item) => item.id === model)) {
        modelOptions.push({ id: model, name: initial?.provider === provider && initial?.model === model ? initial.label : model });
      }
      const activeModel = models.find((item) => item.id === model);
      const efforts = activeModel?.reasoning?.efforts ?? [];
      const selectedModelName = activeModel?.name ?? (initial?.provider === provider && initial?.model === model ? initial.label : model);
      const selectedEffortName = efforts.find((item) => item.id === reasoningEffort)?.name ?? (initial?.reasoningEffort === reasoningEffort ? reasoningLabel : reasoningEffort) ?? reasoningEffort;
      function changeProvider(next) {
        setProvider(next);
        setReasoningEffort("");
        setReasoningLabel("");
        if (!next) {
          setModel("");
          return;
        }
        const group = groups.find((item) => item.id === next);
        const preferred = group?.models?.find((item) => next === catalog?.default?.provider && item.id === catalog?.default?.model) ?? group?.models?.[0];
        if (preferred) setModel(preferred.id);
        else if (initial?.provider === next) setModel(initial.model);
        else setModel("");
      }
      async function save() {
        if (working || provider && !model) return;
        setWorking(true);
        const payload = provider && model ? {
          provider,
          model,
          label: selectedModelName || model,
          ...reasoningEffort ? { reasoningEffort, reasoningLabel: selectedEffortName || reasoningEffort } : {}
        } : null;
        const response = await runAction("main.model.save", { model: payload }, "\u4E3B Bot \u6A21\u578B\u914D\u7F6E\u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u6B21\u4E3B Bot \u8F6E\u6B21\u751F\u6548\u3002");
        setWorking(false);
        if (response) onClose();
      }
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        Modal,
        {
          title: "\u4E3B Bot \u6A21\u578B",
          subtitle: "\u53EA\u5F71\u54CD\u4E3B Bot\uFF1B\u9886\u57DF Bot \u4E0E Skill \u5DE5\u4F5C\u4F1A\u8BDD\u4ECD\u4F7F\u7528\u5404\u81EA\u914D\u7F6E\u3002",
          onClose,
          onSubmit: save,
          footer: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { type: "submit", variant: "primary", icon: "check", loading: working, loadingLabel: "\u6B63\u5728\u4FDD\u5B58\u2026", disabled: working || Boolean(provider) && !model, children: "\u4FDD\u5B58\u6A21\u578B" })
          ] }),
          children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainForm", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "\u6A21\u578B\u670D\u52A1", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Select, { value: provider, onChange: (event) => changeProvider(event.target.value), "aria-label": "\u4E3B Bot \u6A21\u578B\u670D\u52A1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "", children: "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B" }),
              groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: group.id, children: group.name ?? group.id }, group.id))
            ] }) }),
            provider ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "\u6A21\u578B", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Select, { value: model, onChange: (event) => {
              setModel(event.target.value);
              setReasoningEffort("");
              setReasoningLabel("");
            }, "aria-label": "\u4E3B Bot \u6A21\u578B", children: [
              !modelOptions.length ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "", children: "\u6CA1\u6709\u53EF\u9009\u6A21\u578B" }) : null,
              modelOptions.map((item) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: item.id, children: item.name ?? item.id }, item.id))
            ] }) }) : null,
            provider && efforts.length ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "\u63A8\u7406\u7B49\u7EA7", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              Select,
              {
                value: reasoningEffort,
                onChange: (event) => {
                  const value = event.target.value;
                  setReasoningEffort(value);
                  setReasoningLabel(efforts.find((item) => item.id === value)?.name ?? value);
                },
                "aria-label": "\u4E3B Bot \u63A8\u7406\u7B49\u7EA7",
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "", children: "\u6A21\u578B\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7" }),
                  efforts.map((item) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: item.id, children: item.name ?? item.id }, item.id))
                ]
              }
            ) }) : null,
            loading ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(InlineLoading, { label: "\u8BFB\u53D6\u6A21\u578B\u76EE\u5F55\u2026" }) : null,
            !loading && catalog && (!catalog.available || !groups.length) ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Notice, { tone: "warn", children: [
              catalog.available ? "DSH \u5F53\u524D\u6CA1\u6709\u53EF\u7528\u6A21\u578B\u3002" : "\u65E0\u6CD5\u8BFB\u53D6 DSH \u6A21\u578B\u76EE\u5F55\u3002",
              catalog.failures?.[0] ? ` ${catalog.failures[0].name}\uFF1A${catalog.failures[0].message}` : "",
              "\u53EF\u4EE5\u4FDD\u5B58\u4E3A\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B\u3002"
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "cs-mainHint", children: provider ? "\u4FDD\u5B58\u540E\u4ECE\u4E3B Bot \u7684\u4E0B\u4E00\u6B21\u8F6E\u6B21\u751F\u6548\uFF1B\u5DF2\u6709\u5BF9\u8BDD\u4FDD\u7559\u3002" : "\u4E3B Bot \u8DDF\u968F DSH \u5F53\u524D\u9ED8\u8BA4\u6A21\u578B\u4E0E\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7\u3002" })
          ] })
        }
      );
    }
    function MemoryEditorModal({ entry, roles, skills, onClose, runAction }) {
      const isNew = entry === null;
      const [kind, setKind] = useState(entry?.kind ?? "preference");
      const [scope, setScope] = useState(entry?.scope ?? "global");
      const [scopeId, setScopeId] = useState(entry?.scopeId ?? "");
      const [text, setText] = useState(entry?.text ?? "");
      const [pinned, setPinned] = useState(Boolean(entry?.pinned));
      const [enabled, setEnabled] = useState(entry?.enabled !== false);
      const [working, setWorking] = useState(false);
      function changeScope(next) {
        setScope(next);
        setScopeId(next === "bot" ? roles[0]?.id ?? "" : next === "skill" ? skills[0]?.id ?? "" : "");
      }
      async function save() {
        if (working || !text.trim() || scope !== "global" && !scopeId.trim()) return;
        setWorking(true);
        const payload = {
          kind,
          scope,
          ...scope !== "global" ? { scopeId: scopeId.trim() } : {},
          text: text.trim(),
          pinned,
          enabled
        };
        const response = isNew ? await runAction("memory.save", payload, "\u8BB0\u5FC6\u5DF2\u4FDD\u5B58\u3002") : await runAction("memory.update", { ...payload, memoryId: entry.id }, "\u8BB0\u5FC6\u5DF2\u66F4\u65B0\u3002");
        setWorking(false);
        if (response) onClose();
      }
      const roleOptions = [...roles];
      const skillOptions = [...skills];
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        Modal,
        {
          title: isNew ? "\u6DFB\u52A0\u8BB0\u5FC6" : "\u7F16\u8F91\u8BB0\u5FC6",
          subtitle: isNew ? "\u53EA\u4FDD\u5B58\u7528\u6237\u786E\u8BA4\u7684\u4E8B\u5B9E\u3001\u504F\u597D\u6216\u51B3\u7B56\uFF1B\u5019\u9009\u4ECD\u9700\u786E\u8BA4\u540E\u624D\u4F1A\u88AB\u4E3B Bot \u4F7F\u7528\u3002" : "\u4FEE\u6539\u6587\u5B57\u3001\u7C7B\u578B\u6216\u4F5C\u7528\u57DF\u4F1A\u751F\u6210\u4E00\u6761\u65B0\u8BB0\u5FC6\uFF0C\u65E7\u8BB0\u5F55\u4FDD\u7559\u4E3A\u5386\u53F2\u3002",
          onClose,
          onSubmit: save,
          footer: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { type: "submit", variant: "primary", icon: "check", loading: working, loadingLabel: "\u6B63\u5728\u4FDD\u5B58\u2026", disabled: working || !text.trim() || scope !== "global" && !scopeId.trim(), children: "\u4FDD\u5B58\u8BB0\u5FC6" })
          ] }),
          children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainForm", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainFormRow", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "\u7C7B\u578B", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Select, { value: kind, onChange: (event) => setKind(event.target.value), "aria-label": "\u8BB0\u5FC6\u7C7B\u578B", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "preference", children: "\u504F\u597D" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "decision", children: "\u51B3\u7B56" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "fact", children: "\u4E8B\u5B9E" })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "\u4F5C\u7528\u57DF", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Select, { value: scope, onChange: (event) => changeScope(event.target.value), "aria-label": "\u8BB0\u5FC6\u4F5C\u7528\u57DF", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "global", children: "\u5168\u5C40" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "bot", children: "\u67D0\u4E2A Bot" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "skill", children: "\u67D0\u4E2A Skill" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "project", children: "\u67D0\u4E2A\u9879\u76EE" })
              ] }) })
            ] }),
            scope === "bot" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "Bot", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Select, { value: scopeId, onChange: (event) => setScopeId(event.target.value), "aria-label": "\u8BB0\u5FC6\u6240\u5C5E Bot", children: [
              !roleOptions.some((role) => role.id === scopeId) ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: scopeId || "", children: scopeId ? "\u5DF2\u5220\u9664\u7684 Bot" : "\u8BF7\u9009\u62E9 Bot" }) : null,
              roleOptions.map((role) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: role.id, children: role.name }, role.id))
            ] }) }) : null,
            scope === "skill" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "Skill", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Select, { value: scopeId, onChange: (event) => setScopeId(event.target.value), "aria-label": "\u8BB0\u5FC6\u6240\u5C5E Skill", children: [
              !skillOptions.some((skill) => skill.id === scopeId) ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: scopeId || "", children: scopeId ? "\u5DF2\u5220\u9664\u7684 Skill" : "\u8BF7\u9009\u62E9 Skill" }) : null,
              skillOptions.map((skill) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: skill.id, children: skill.name }, skill.id))
            ] }) }) : null,
            scope === "project" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "\u9879\u76EE\u540D", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(TextInput, { value: scopeId, onChange: (event) => setScopeId(event.target.value), placeholder: "\u4F8B\u5982\uFF1A\u516C\u4F17\u53F7\u4E13\u680F", "aria-label": "\u8BB0\u5FC6\u6240\u5C5E\u9879\u76EE", maxLength: 120 }) }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "\u5185\u5BB9", hint: "\u7B80\u6D01\u3001\u81EA\u5305\u542B\u7684\u4E00\u6761\u4E8B\u5B9E\u6216\u504F\u597D\uFF1B\u4E0D\u8981\u4FDD\u5B58\u4E34\u65F6\u4EFB\u52A1\u8FDB\u5EA6\u6216\u5BC6\u94A5\u3002", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(TextArea, { value: text, onChange: (event) => setText(event.target.value), rows: 4, maxLength: 2e3, "aria-label": "\u8BB0\u5FC6\u5185\u5BB9" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainSwitches", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Switch, { checked: pinned, onChange: setPinned, label: "\u7F6E\u9876" }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Switch, { checked: enabled, onChange: setEnabled, label: "\u542F\u7528\uFF08\u53C2\u4E0E\u53EC\u56DE\uFF09" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "cs-mainHint", children: "\u5019\u9009\u8BB0\u5FC6\u53EA\u80FD\u5728\u300C\u5F85\u786E\u8BA4\u5019\u9009\u300D\u4E2D\u786E\u8BA4\u6216\u5FFD\u7565\uFF1B\u8FD9\u91CC\u4FDD\u5B58\u7684\u662F\u7528\u6237\u786E\u8BA4\u7684\u8BB0\u5FC6\u3002" })
          ] })
        }
      );
    }
    function MemoryIoModal({ mode, memories, onClose, runAction }) {
      const [text, setText] = useState(mode === "export" ? JSON.stringify({ version: 1, entries: memories }, null, 2) : "");
      const [error, setError] = useState("");
      const [copied, setCopied] = useState(false);
      const [working, setWorking] = useState(false);
      async function copy() {
        try {
          if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          }
        } catch {
          setCopied(false);
        }
      }
      async function importJson() {
        setError("");
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch {
          setError("\u4E0D\u662F\u6709\u6548\u7684 JSON\uFF0C\u8BF7\u68C0\u67E5\u7C98\u8D34\u5185\u5BB9\u3002");
          return;
        }
        setWorking(true);
        const response = await runAction("memory.import", { data: parsed, mode: "merge" }, "\u8BB0\u5FC6\u5DF2\u5BFC\u5165\u3002");
        setWorking(false);
        if (response) onClose();
      }
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        Modal,
        {
          title: mode === "export" ? "\u5BFC\u51FA\u8BB0\u5FC6" : "\u5BFC\u5165\u8BB0\u5FC6",
          subtitle: mode === "export" ? "\u5305\u542B active\u3001\u5019\u9009\u4E0E\u5DF2\u66FF\u4EE3\u7684\u5386\u53F2\u6761\u76EE\uFF1B\u6587\u4EF6\u4E0D\u79BB\u5F00\u672C\u673A\u3002" : "\u53EA\u652F\u6301 merge\uFF1A\u540C id \u66F4\u65B0\uFF0C\u65B0 id \u8FFD\u52A0\uFF1B\u5168\u90E8\u6821\u9A8C\u901A\u8FC7\u624D\u5199\u5165\uFF0C\u4E0D\u4F1A\u5220\u9664\u73B0\u6709\u8BB0\u5FC6\u3002",
          onClose,
          onSubmit: mode === "import" ? importJson : void 0,
          wide: true,
          footer: mode === "import" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { type: "submit", variant: "primary", icon: "upload", loading: working, loadingLabel: "\u6B63\u5728\u5BFC\u5165\u2026", disabled: working || !text.trim(), children: "\u5BFC\u5165\u8BB0\u5FC6" })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { onClick: onClose, children: "\u5173\u95ED" }),
          children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainForm", children: [
            mode === "export" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "JSON", hint: "\u53EF\u590D\u5236\u4E0B\u9762\u7684 JSON \u4FDD\u5B58\uFF1B\u5305\u542B\u6240\u6709\u72B6\u6001\u4E0E\u5386\u53F2\uFF0C\u7528\u4E8E\u5907\u4EFD\u6216\u8FC1\u79FB\u3002", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(TextArea, { value: text, readOnly: true, rows: 14, "aria-label": "\u5BFC\u51FA\u7684\u8BB0\u5FC6 JSON" }) }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Field, { label: "\u8BB0\u5FC6 JSON", hint: "\u7C98\u8D34\u7531\u300C\u5BFC\u51FA\u8BB0\u5FC6\u300D\u5F97\u5230\u7684 JSON\uFF1B\u6240\u6709\u6761\u76EE\u5FC5\u987B\u5408\u6CD5\u3002", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(TextArea, { value: text, onChange: (event) => setText(event.target.value), rows: 14, "aria-label": "\u8981\u5BFC\u5165\u7684\u8BB0\u5FC6 JSON", placeholder: '{"version":1,"entries":[]}' }) }),
            error ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(InlineError, { children: error }) : null,
            mode === "export" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainButtons", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { icon: "copy", onClick: () => {
              void copy();
            }, children: copied ? "\u5DF2\u590D\u5236" : "\u590D\u5236 JSON" }) }) : null
          ] })
        }
      );
    }
    function MainPage({ snapshot, runAction, onOpenSession }) {
      const mainBot = snapshot.mainBot;
      const jobs = snapshot.jobs ?? [];
      const approvals = snapshot.approvals ?? [];
      const memories = snapshot.memories ?? [];
      const pendingApprovals = approvals.filter((approval) => approval.status === "pending");
      const liveMemories = memories.filter((entry) => !entry.supersededBy);
      const activeMemories = liveMemories.filter((entry) => entry.status === "active");
      const candidates = liveMemories.filter((entry) => entry.status === "candidate");
      const supersededCount = memories.filter((entry) => entry.supersededBy).length;
      const [starting, setStarting] = useState(false);
      const [modelOpen, setModelOpen] = useState(false);
      const [decidingId, setDecidingId] = useState("");
      const [decisionNote, setDecisionNote] = useState("");
      const [memoryEditor, setMemoryEditor] = useState(void 0);
      const [memoryIo, setMemoryIo] = useState("");
      const [deleteTarget, setDeleteTarget] = useState(null);
      const [query, setQuery] = useState("");
      const [memoryBusy, setMemoryBusy] = useState("");
      const visibleActive = activeMemories.filter((entry) => !query.trim() || entry.text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
      const visibleCandidates = candidates.filter((entry) => !query.trim() || entry.text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
      async function startMain() {
        if (starting) return;
        setStarting(true);
        const response = await runAction("main.start");
        setStarting(false);
        const sessionId = response?.result?.sessionId ?? response?.snapshot?.mainBot?.sessionId;
        if (typeof sessionId === "string") await onOpenSession(sessionId);
      }
      async function decide(approval, approved) {
        if (decidingId) return;
        setDecidingId(approval.id);
        setDecisionNote("");
        const response = await runAction("main.approval.decide", { approvalId: approval.id, approved });
        setDecidingId("");
        if (!response) return;
        const result = response.result;
        if (result?.stale) setDecisionNote("\u8FD9\u5F20\u5361\u5BF9\u5E94\u7684\u5185\u5BB9\u5DF2\u7ECF\u53D8\u5316\uFF0C\u65E7\u5361\u5DF2\u5931\u6548\uFF0C\u6CA1\u6709\u6267\u884C\u3002\u8BF7\u67E5\u770B\u6700\u65B0\u4EFB\u52A1\u6216\u8349\u7A3F\u540E\u91CD\u65B0\u786E\u8BA4\u3002");
        else setDecisionNote(approved ? "\u5DF2\u786E\u8BA4\uFF0CHost \u5DF2\u6309\u786E\u8BA4\u5185\u5BB9\u89E6\u53D1\u4E0B\u4E00\u6B65\u3002" : "\u5DF2\u62D2\u7EDD\uFF1B\u4EFB\u52A1\u4E66\u6216\u8349\u7A3F\u4ECD\u7136\u4FDD\u7559\uFF0C\u53EF\u4EE5\u7EE7\u7EED\u4FEE\u6539\u3002");
      }
      async function memoryAction(type, payload, successMessage, id = "") {
        if (memoryBusy) return;
        setMemoryBusy(id);
        await runAction(type, payload, successMessage);
        setMemoryBusy("");
      }
      async function toggleMemory(entry, patch, message) {
        await memoryAction("memory.update", { memoryId: entry.id, ...patch }, message, entry.id);
      }
      async function confirmDelete() {
        if (!deleteTarget) return;
        const candidate = deleteTarget.status === "candidate";
        const target = deleteTarget;
        setDeleteTarget(null);
        await memoryAction("memory.remove", { memoryId: target.id }, candidate ? "\u5DF2\u5FFD\u7565\u5019\u9009\u8BB0\u5FC6\u3002" : "\u8BB0\u5FC6\u5DF2\u5220\u9664\u3002", target.id);
      }
      const modelLabel = mainBot?.model ? `${mainBot.model.label} \xB7 ${mainBot.model.provider}${mainBot.model.reasoningLabel ? ` \xB7 ${mainBot.model.reasoningLabel}` : ""}` : "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B";
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-page cs-mainPage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          PageHeading,
          {
            title: "\u4E3B Bot",
            description: "\u603B\u63A7\u4EFB\u52A1\u3001\u786E\u8BA4\u4E0B\u4E00\u6B65\uFF0C\u7BA1\u7406\u957F\u671F\u8BB0\u5FC6\u3002",
            actions: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { icon: "settings", onClick: () => setModelOpen(true), disabled: !mainBot, children: "\u6A21\u578B" }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { variant: "primary", icon: "sparkle", loading: starting, loadingLabel: "\u6B63\u5728\u8FDB\u5165\u2026", onClick: () => {
                void startMain();
              }, children: mainBot ? "\u7EE7\u7EED\u5BF9\u8BDD" : "\u5F00\u59CB\u5BF9\u8BDD" })
            ] })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Card, { className: "cs-mainHero", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainHeroMain", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainHeroIcon", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "sparkle", size: 20 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainHeroTitle", children: "\u4E3B Bot \u662F\u4F60\u7684\u603B\u63A7\u52A9\u624B" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "cs-mainHint", children: mainBot ? "\u5728\u539F\u751F DSH \u4F1A\u8BDD\u91CC\u5BF9\u8BDD\u3002\u6D3E\u5DE5\u3001\u786E\u8BA4\u548C\u8BB0\u5FC6\u7531\u96D5\u9F99\u9601\u4E3B\u9875\u9762\u4E0E Host \u7BA1\u7406\u3002" : "\u8FD8\u6CA1\u6709\u4E3B Bot \u4F1A\u8BDD\u3002\u70B9\u51FB\u300C\u5F00\u59CB\u5BF9\u8BDD\u300D\uFF0C\u8FDB\u5165\u4E00\u6761\u6301\u4E45\u7684 DSH \u539F\u751F\u4F1A\u8BDD\u3002" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainHeroMeta", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: modelLabel }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
                pendingApprovals.length,
                " \u9879\u5F85\u786E\u8BA4"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
                jobs.filter((job) => job.status === "running" || job.status === "waiting" || job.status === "awaiting_confirmation").length,
                " \u9879\u8FDB\u884C\u4E2D"
              ] })
            ] })
          ] }),
          decisionNote ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Notice, { tone: "info", children: decisionNote }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { "aria-label": "\u5F85\u786E\u8BA4", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              SectionHeader,
              {
                title: "\u5F85\u786E\u8BA4",
                actions: pendingApprovals.length ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Badge, { tone: "warning", children: [
                  pendingApprovals.length,
                  " \u9879"
                ] }) : null
              }
            ),
            pendingApprovals.length ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainCards", children: pendingApprovals.map((approval) => {
              const deciding = decidingId === approval.id;
              return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Card, { className: "cs-mainApproval", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainApprovalHead", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainItemTitle", children: approval.title }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainItemSub", children: [
                      approval.detail,
                      " \xB7 ",
                      formatTime(approval.createdAt)
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Badge, { tone: "warning", children: approval.kind === "execute" ? "\u5F00\u59CB\u521B\u4F5C" : "\u53D1\u5E03 Skill" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainButtons", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                    Button,
                    {
                      size: "sm",
                      onClick: () => {
                        void decide(approval, false);
                      },
                      disabled: Boolean(decidingId),
                      loading: deciding,
                      loadingLabel: "\u5904\u7406\u4E2D\u2026",
                      children: "\u62D2\u7EDD"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                    Button,
                    {
                      size: "sm",
                      variant: "primary",
                      icon: "check",
                      onClick: () => {
                        void decide(approval, true);
                      },
                      disabled: Boolean(decidingId),
                      loading: deciding,
                      loadingLabel: "\u5904\u7406\u4E2D\u2026",
                      "aria-label": `\u786E\u8BA4 ${approval.title}`,
                      children: approval.kind === "execute" ? "\u786E\u8BA4\u6267\u884C" : "\u786E\u8BA4\u53D1\u5E03"
                    }
                  )
                ] })
              ] }, approval.id);
            }) }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(EmptyState, { inline: true, icon: "check", title: "\u6CA1\u6709\u7B49\u5F85\u4F60\u786E\u8BA4\u7684\u5361\u7247", description: "\u4EFB\u52A1\u4E66\u4FDD\u5B58\u6216\u8BF7\u6C42\u53D1\u5E03\u540E\uFF0C\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { "aria-label": "\u4EFB\u52A1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              SectionHeader,
              {
                title: "\u4EFB\u52A1",
                actions: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "cs-mainCount", children: [
                  jobs.length,
                  " \u9879"
                ] })
              }
            ),
            jobs.length ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainCards", children: jobs.map((job) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Card, { className: "cs-mainJob", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainJobHead", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainJobHeading", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainItemTitle", children: job.title }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainItemSub", children: [
                    JOB_KIND[job.kind] ?? job.kind,
                    job.roleName ? ` \xB7 ${job.roleName}` : "",
                    job.skillName ? ` \xB7 ${job.skillName}` : "",
                    ` \xB7 ${formatTime(job.updatedAt)}`
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Badge, { tone: statusTone(job.status), children: JOB_STATUS[job.status] ?? job.status })
              ] }),
              job.error ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainJobError", children: job.error }) : null,
              job.summary && !job.error ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "cs-mainJobSummary", children: job.summary }) : null,
              job.compare ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("details", { className: "cs-mainCompare", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("summary", { children: "\u67E5\u770B A/B \u5BF9\u6BD4\u7ED3\u679C" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("pre", { children: JSON.stringify(job.compare, null, 2) })
              ] }) : null,
              job.workerSessionId ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainButtons", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                Button,
                {
                  size: "sm",
                  variant: "quiet",
                  icon: "arrowRight",
                  onClick: () => {
                    void onOpenSession(job.workerSessionId);
                  },
                  "aria-label": `\u6253\u5F00\u300C${job.title}\u300D\u7684\u5DE5\u4F5C\u4F1A\u8BDD`,
                  children: "\u6253\u5F00\u5DE5\u4F5C\u4F1A\u8BDD"
                }
              ) }) : null
            ] }, job.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(EmptyState, { inline: true, icon: "flow", title: "\u8FD8\u6CA1\u6709\u4EFB\u52A1", description: "\u5728\u4E3B Bot \u5BF9\u8BDD\u91CC\u8BF4\u51FA\u76EE\u6807\uFF0C\u5B83\u4F1A\u9009\u62E9\u5408\u9002\u7684\u9886\u57DF Bot \u5F00\u59CB\u4EFB\u52A1\u4E66\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { "aria-label": "\u8BB0\u5FC6", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              SectionHeader,
              {
                title: "\u8BB0\u5FC6",
                actions: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainButtons", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { size: "sm", icon: "upload", onClick: () => setMemoryIo("import"), children: "\u5BFC\u5165" }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { size: "sm", icon: "download", onClick: () => setMemoryIo("export"), children: "\u5BFC\u51FA" }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { size: "sm", variant: "primary", icon: "plus", onClick: () => setMemoryEditor(null), children: "\u6DFB\u52A0\u8BB0\u5FC6" })
                ] })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainMemToolbar", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                TextInput,
                {
                  value: query,
                  onChange: (event) => setQuery(event.target.value),
                  placeholder: "\u641C\u7D22\u8BB0\u5FC6\u5185\u5BB9\u2026",
                  "aria-label": "\u641C\u7D22\u8BB0\u5FC6",
                  className: "cs-mainMemSearch"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "cs-mainCount", children: [
                activeMemories.length,
                " \u6761\u5DF2\u786E\u8BA4 \xB7 ",
                candidates.length,
                " \u6761\u5019\u9009",
                supersededCount ? ` \xB7 ${supersededCount} \u6761\u5386\u53F2` : ""
              ] })
            ] }),
            candidates.length ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainMemoryGroup", "aria-label": "\u5F85\u786E\u8BA4\u5019\u9009", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainMemoryGroupTitle", children: "\u5F85\u786E\u8BA4\u5019\u9009" }),
              visibleCandidates.length ? visibleCandidates.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Card, { className: "cs-memoryItem cs-memoryItem--candidate", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-memoryHead", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-memoryMeta", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Badge, { tone: "warning", children: "\u5019\u9009" }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: KIND_LABEL[entry.kind] ?? entry.kind }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
                      SCOPE_LABEL[entry.scope] ?? entry.scope,
                      entry.scopeId ? ` \xB7 ${entry.scopeId}` : ""
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: FORMED_BY_LABEL[entry.formedBy] ?? entry.formedBy })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainButtons", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                      Button,
                      {
                        size: "sm",
                        variant: "primary",
                        icon: "check",
                        onClick: () => {
                          void memoryAction("memory.confirm", { memoryId: entry.id }, "\u5019\u9009\u8BB0\u5FC6\u5DF2\u786E\u8BA4\uFF0C\u5C06\u53C2\u4E0E\u53EC\u56DE\u3002", entry.id);
                        },
                        disabled: Boolean(memoryBusy),
                        loading: memoryBusy === entry.id,
                        loadingLabel: "\u786E\u8BA4\u4E2D\u2026",
                        children: "\u786E\u8BA4"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { size: "sm", onClick: () => setDeleteTarget(entry), disabled: Boolean(memoryBusy), children: "\u5FFD\u7565" })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "cs-memoryText", children: entry.text }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainItemSub", children: "\u5019\u9009\u4E0D\u4F1A\u53C2\u4E0E\u53EC\u56DE\uFF1B\u786E\u8BA4\u540E\u4ECD\u53EF\u968F\u65F6\u6682\u505C\u6216\u7F16\u8F91\u3002" })
              ] }, entry.id)) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainHint", children: [
                "\u6CA1\u6709\u5339\u914D\u300C",
                query,
                "\u300D\u7684\u5019\u9009\u3002"
              ] })
            ] }) : null,
            visibleActive.length ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainMemoryGroup", "aria-label": "\u5DF2\u786E\u8BA4\u8BB0\u5FC6", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "cs-mainMemoryGroupTitle", children: "\u5DF2\u786E\u8BA4\u8BB0\u5FC6" }),
              visibleActive.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Card, { className: `cs-memoryItem${entry.enabled ? "" : " cs-memoryItem--paused"}`, children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-memoryHead", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-memoryMeta", children: [
                    !entry.enabled ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Badge, { tone: "neutral", children: "\u5DF2\u6682\u505C" }) : null,
                    entry.pinned ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Badge, { tone: "success", children: "\u7F6E\u9876" }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: KIND_LABEL[entry.kind] ?? entry.kind }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
                      SCOPE_LABEL[entry.scope] ?? entry.scope,
                      entry.scopeId ? ` \xB7 ${entry.scopeId}` : ""
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: FORMED_BY_LABEL[entry.formedBy] ?? entry.formedBy })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainButtons", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { size: "sm", onClick: () => {
                      void toggleMemory(entry, { pinned: !entry.pinned }, entry.pinned ? "\u5DF2\u53D6\u6D88\u7F6E\u9876\u3002" : "\u5DF2\u7F6E\u9876\u3002");
                    }, disabled: Boolean(memoryBusy), children: entry.pinned ? "\u53D6\u6D88\u7F6E\u9876" : "\u7F6E\u9876" }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { size: "sm", onClick: () => {
                      void toggleMemory(entry, { enabled: !entry.enabled }, entry.enabled ? "\u8BB0\u5FC6\u5DF2\u6682\u505C\uFF0C\u4E0D\u53C2\u4E0E\u53EC\u56DE\u3002" : "\u8BB0\u5FC6\u5DF2\u542F\u7528\u3002");
                    }, disabled: Boolean(memoryBusy), children: entry.enabled ? "\u6682\u505C" : "\u542F\u7528" }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { size: "sm", variant: "quiet", icon: "edit", onClick: () => setMemoryEditor(entry), disabled: Boolean(memoryBusy), children: "\u7F16\u8F91" }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { size: "sm", variant: "quiet", icon: "trash", onClick: () => setDeleteTarget(entry), disabled: Boolean(memoryBusy), "aria-label": `\u5220\u9664\u8BB0\u5FC6\uFF1A${entry.text.slice(0, 20)}`, children: "\u5220\u9664" })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "cs-memoryText", children: entry.text }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainItemSub", children: [
                  entry.sourceSessionId ? "\u6765\u6E90\uFF1A\u4E3B Bot \u4F1A\u8BDD" : entry.sourceJobId ? "\u6765\u6E90\uFF1A\u4EFB\u52A1" : "\u6765\u6E90\uFF1A\u672C\u5730",
                  entry.updatedAt ? ` \xB7 \u66F4\u65B0\u4E8E ${formatTime(entry.updatedAt)}` : ""
                ] })
              ] }, entry.id))
            ] }) : null,
            !visibleActive.length && !visibleCandidates.length ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(EmptyState, { inline: true, icon: "book", title: query ? "\u6CA1\u6709\u5339\u914D\u7684\u8BB0\u5FC6" : "\u8FD8\u6CA1\u6709\u8BB0\u5FC6", description: query ? "\u6362\u4E00\u4E2A\u5173\u952E\u8BCD\u8BD5\u8BD5\u3002" : "\u4F60\u53EF\u4EE5\u5728\u5BF9\u8BDD\u91CC\u8BF4\u300C\u8BB0\u4F4F\u2026\u300D\uFF0C\u6216\u5728\u8FD9\u91CC\u624B\u52A8\u6DFB\u52A0\u4E00\u6761\u957F\u671F\u4E8B\u5B9E\u3002" }) : null,
            visibleActive.length === 0 && visibleCandidates.length > 0 && query ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "cs-mainHint", children: [
              "\u6CA1\u6709\u5339\u914D\u300C",
              query,
              "\u300D\u7684\u5DF2\u786E\u8BA4\u8BB0\u5FC6\u3002"
            ] }) : null
          ] })
        ] }),
        modelOpen ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(MainModelModal, { mainBot, onClose: () => setModelOpen(false), runAction }) : null,
        memoryEditor !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          MemoryEditorModal,
          {
            entry: memoryEditor,
            roles: snapshot.roles,
            skills: snapshot.skills,
            onClose: () => setMemoryEditor(void 0),
            runAction
          },
          memoryEditor?.id ?? "new-memory"
        ) : null,
        memoryIo ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(MemoryIoModal, { mode: memoryIo, memories, onClose: () => setMemoryIo(""), runAction }) : null,
        deleteTarget ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          ConfirmDialog,
          {
            title: deleteTarget.status === "candidate" ? "\u5FFD\u7565\u5019\u9009\u8BB0\u5FC6" : "\u5220\u9664\u8BB0\u5FC6",
            message: deleteTarget.status === "candidate" ? `\u5FFD\u7565\u5E76\u5220\u9664\u8FD9\u6761\u5019\u9009\u8BB0\u5FC6\uFF1F

${deleteTarget.text}` : `\u5220\u9664\u8FD9\u6761\u8BB0\u5FC6\uFF1F\u5220\u9664\u540E\u4E0D\u4F1A\u53C2\u4E0E\u53EC\u56DE\uFF0C\u4E14\u4E0D\u4F1A\u51FA\u73B0\u5728\u5BFC\u51FA\u4E2D\u3002

${deleteTarget.text}`,
            confirmLabel: deleteTarget.status === "candidate" ? "\u5FFD\u7565\u5E76\u5220\u9664" : "\u5220\u9664\u8BB0\u5FC6",
            onCancel: () => setDeleteTarget(null),
            onConfirm: () => {
              void confirmDelete();
            }
          }
        ) : null
      ] });
    }
    return { MainPage };
  }

  // src/client/styles.ts
  var STUDIO_CSS = `
.cs-shell {
  /* DESIGN.md v0.6 \u2014 warm paper & moss ink, an editorial quiet workspace. */
  --cs-bg: #edece4;
  --cs-surface: #faf9f4;
  --cs-surface2: #e7e6dc;
  --cs-overlay: #f9f8f2;
  --cs-border: rgba(27, 31, 26, .13);
  --cs-border-strong: rgba(27, 31, 26, .28);
  --cs-text: #1e221d;
  --cs-muted: #6b6e63;
  --cs-brand: #294a39;
  --cs-success: #2f6048;
  --cs-warn: #8b5a22;
  --cs-error: #a44635;
  --cs-idle: #7e8075;
  --cs-brand-soft: color-mix(in srgb, var(--cs-brand) 9%, transparent);
  --cs-brand-soft-strong: color-mix(in srgb, var(--cs-brand) 16%, transparent);
  --cs-shadow: 0 28px 64px -24px rgba(23, 30, 24, .34), 0 2px 8px rgba(23, 30, 24, .06);
  --cs-shadow-soft: 0 1px 2px rgba(23, 30, 24, .04), 0 16px 36px -28px rgba(23, 30, 24, .28);
  --cs-on-brand: #f7f6ef;
  --cs-ink: #1c211c;
  --cs-ink-surface: #2b312a;
  --cs-ink-bone: #ecece2;
  --cs-ink-muted: #b0b6a9;
  --cs-ink-border: rgba(236, 236, 226, .15);
  --cs-sky: #e2ece9;
  --cs-blue: #3e7c7c;
  --cs-accent: #b36249;
  --cs-accent-soft: color-mix(in srgb, var(--cs-accent) 12%, transparent);
  --cs-font-ui: Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --cs-font-display: "Iowan Old Style", "Palatino Linotype", "Songti SC", "STSong", "Noto Serif CJK SC", Georgia, serif;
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
.cs-shell .cs-cardSub, .cs-sectionSub, .cs-editorDesc, .cs-roleTagline, .cs-roleDesc, .cs-channelDesc, .cs-modelDesc, .cs-modelNote { display: none !important; }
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
/* v0.9 \u2014 per-Bot model and reasoning summary */
.cs-shell .cs-roleModel { margin-top: 4px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }

/* v0.10 \u2014 main Bot workspace: approvals, jobs and local memories */
.cs-shell .cs-mainHero { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px 24px; padding: 22px 24px; border-color: color-mix(in srgb, var(--cs-brand) 20%, var(--cs-border)); background: linear-gradient(120deg, var(--cs-surface), color-mix(in srgb, var(--cs-brand-soft) 55%, var(--cs-surface))); }
.cs-shell .cs-mainHeroMain { display: flex; align-items: center; gap: 13px; min-width: 0; }
.cs-shell .cs-mainHeroIcon { display: grid; place-items: center; flex: 0 0 auto; width: 40px; height: 40px; border-radius: 12px; background: var(--cs-brand-soft-strong); color: var(--cs-brand); }
.cs-shell .cs-mainHeroTitle { margin-bottom: 3px; font-family: var(--cs-font-display); font-size: 21px; line-height: 1.35; letter-spacing: -.012em; }
.cs-shell .cs-mainHint { color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
.cs-shell .cs-mainHeroMeta { display: flex; flex-wrap: wrap; gap: 6px 14px; color: var(--cs-muted); font-size: 12px; }
.cs-shell .cs-mainHeroMeta span + span::before { content: '\xB7'; margin-right: 14px; color: var(--cs-border-strong); }
.cs-shell .cs-mainCount { color: var(--cs-muted); font-size: 12px; white-space: nowrap; }
.cs-shell .cs-mainCards { display: flex; flex-direction: column; gap: 9px; }
.cs-shell .cs-mainApproval, .cs-shell .cs-mainJob { padding: 16px 18px; }
.cs-shell .cs-mainApproval { border-left: 3px solid var(--cs-warn); }
.cs-shell .cs-mainApprovalHead, .cs-shell .cs-mainJobHead, .cs-shell .cs-memoryHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.cs-shell .cs-mainJobHeading { min-width: 0; }
.cs-shell .cs-mainItemTitle { overflow-wrap: anywhere; font-size: 14px; font-weight: 600; line-height: 1.5; }
.cs-shell .cs-mainItemSub { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; }
.cs-shell .cs-mainButtons { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 7px; margin-top: 12px; }
.cs-shell .cs-mainApproval .cs-mainButtons, .cs-shell .cs-mainJob .cs-mainButtons { margin-top: 12px; }
.cs-shell .cs-mainJobSummary { margin-top: 10px; color: var(--cs-text); font-size: 12.5px; line-height: 1.75; white-space: pre-wrap; }
.cs-shell .cs-mainJobError { margin-top: 10px; padding: 9px 11px; border-radius: 8px; background: color-mix(in srgb, var(--cs-error) 8%, transparent); color: var(--cs-error); font-size: 12px; line-height: 1.65; }
.cs-shell .cs-mainCompare { margin-top: 10px; font-size: 12px; }
.cs-shell .cs-mainCompare summary { cursor: pointer; color: var(--cs-muted); }
.cs-shell .cs-mainCompare pre { max-height: 280px; margin: 8px 0 0; padding: 11px; overflow: auto; border-radius: 8px; background: var(--cs-surface2); color: var(--cs-text); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.cs-shell .cs-mainMemToolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.cs-shell .cs-mainMemSearch { max-width: 300px; }
.cs-shell .cs-mainMemoryGroup { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; }
.cs-shell .cs-mainMemoryGroupTitle { color: var(--cs-muted); font-size: 12px; font-weight: 600; letter-spacing: .03em; }
.cs-shell .cs-memoryItem { padding: 14px 16px; }
.cs-shell .cs-memoryItem--candidate { border-style: dashed; border-color: color-mix(in srgb, var(--cs-warn) 38%, var(--cs-border)); }
.cs-shell .cs-memoryItem--paused { background: color-mix(in srgb, var(--cs-surface2) 55%, var(--cs-surface)); }
.cs-shell .cs-memoryItem--paused .cs-memoryText { color: var(--cs-muted); }
.cs-shell .cs-memoryMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.7; }
.cs-shell .cs-memoryText { margin-top: 8px; color: var(--cs-text); font-size: 13px; line-height: 1.75; white-space: pre-wrap; overflow-wrap: anywhere; }
.cs-shell .cs-mainForm { display: flex; flex-direction: column; gap: 13px; }
.cs-shell .cs-mainFormRow { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px; }
.cs-shell .cs-mainSwitches { display: flex; flex-wrap: wrap; gap: 10px 22px; }
.cs-shell .cs-memoryItem .cs-mainButtons { margin-top: 0; flex-wrap: wrap; }
@media (max-width: 860px) {
  .cs-shell .cs-mainApprovalHead, .cs-shell .cs-mainJobHead, .cs-shell .cs-memoryHead { flex-direction: column; }
  .cs-shell .cs-memoryHead .cs-mainButtons { justify-content: flex-start; }
  .cs-shell .cs-mainMemToolbar { align-items: stretch; flex-direction: column; }
  .cs-shell .cs-mainMemSearch { max-width: none; }
  .cs-shell .cs-mainFormRow { grid-template-columns: minmax(0, 1fr); }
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

/* v0.3 \u2014 brief \u2192 confirm \u2192 execution, Agent-authored Skill */
.cs-inlineNotice { display: flex; align-items: center; gap: 10px; margin: 12px 0; padding: 10px 12px; border: 1px solid var(--cs-border); border-left: 2px solid var(--cs-muted); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 64%, transparent); color: var(--cs-text); font-size: 12.5px; line-height: 1.55; }
.cs-inlineNotice > span { flex: 1; min-width: 0; }
.cs-inlineNotice--warn { border-left-color: var(--cs-warn); color: var(--cs-warn); }
.cs-inlineNotice--info { border-left-color: var(--cs-blue); }
.cs-confirmText { color: var(--cs-ink-bone); font-size: 13px; line-height: 1.7; }
.cs-skillSummary { margin-top: 5px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.55; }
.cs-skillContentHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; }
.cs-skillReadonly { min-height: 360px; max-height: 480px; overflow: auto; margin: 8px 0 0; padding: 18px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); color: var(--cs-text); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; line-height: 1.8; white-space: pre-wrap; word-break: break-word; }
.cs-skillFolder { display: grid; grid-template-columns: 224px minmax(0, 1fr); gap: 10px; align-items: stretch; margin-top: 8px; }
.cs-skillTree { min-height: 360px; padding: 8px 6px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); font-size: 12px; }
.cs-skillRoot { display: flex; align-items: center; gap: 6px; padding: 5px 5px 10px; border-bottom: 1px solid var(--cs-border); color: var(--cs-text); font-size: 12px; font-weight: 500; }
.cs-skillRootName { min-width: 0; overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
.cs-skillRootCount { margin-left: auto; color: var(--cs-muted); font-size: 10.5px; font-weight: 400; white-space: nowrap; }
.cs-skillGroup { margin-top: 9px; }
.cs-skillGroupName { display: flex; align-items: center; gap: 5px; padding: 3px 6px; color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; }
.cs-skillFileButton { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 28px; padding: 4px 6px 4px 16px; border: 0; border-left: 2px solid transparent; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 11.5px; line-height: 1.45; text-align: left; overflow-wrap: anywhere; }
.cs-skillFileButton:hover { background: var(--cs-surface2); color: var(--cs-text); }
.cs-skillFileButton--active { border-left-color: var(--cs-ink); background: var(--cs-surface2); color: var(--cs-text); font-weight: 500; }
.cs-skillFilePane { min-width: 0; }
.cs-skillFilePath { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 7px; min-height: 36px; padding: 8px 12px; border: 1px solid var(--cs-border); border-bottom: 0; background: var(--cs-surface2); color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; line-height: 1.4; overflow-wrap: anywhere; }
.cs-skillFilePath > span:not(.cs-skillFileKind) { flex: 1; min-width: 0; }
.cs-skillFileKind { flex-basis: 100%; margin-left: 20px; color: var(--cs-muted); font-size: 10.5px; white-space: nowrap; }
.cs-skillFolder .cs-skillReadonly { min-height: 324px; max-height: 444px; margin: 0; border-top: 0; }

.cs-composer { margin-top: 24px; padding: 20px 20px 14px; border: 1px solid var(--cs-text); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 72%, transparent); }
.cs-composer:focus-within { border-color: var(--cs-ink); }
.cs-composerInput { display: block; width: 100%; min-height: 132px; padding: 0; border: 0; outline: none; background: transparent; color: var(--cs-text); font-size: 16px; line-height: 1.75; resize: vertical; }
.cs-composerInput::placeholder { color: var(--cs-muted); opacity: .85; }
.cs-composerInput:focus-visible { outline: none; }
.cs-composerBar { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 16px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
.cs-composerControls { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 18px; min-width: 0; flex: 1; }
.cs-composerField { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cs-composerLabel { display: inline-flex; align-items: center; gap: 5px; color: var(--cs-muted); font-size: 12px; white-space: nowrap; }
.cs-composerSelect { min-height: 32px; max-width: 190px; padding: 4px 26px 4px 8px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); color: var(--cs-text); font-size: 12.5px; }
.cs-composerSend { min-height: 38px; white-space: nowrap; }
.cs-channelPicker { display: flex; flex-wrap: wrap; gap: 6px; }
.cs-channelPick { display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 4px 10px; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-muted); font-size: 12px; line-height: 1.2; }
.cs-channelPick:hover { border-color: var(--cs-border-strong); color: var(--cs-text); }
.cs-channelPick--active { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); }
.cs-channelDot { width: 6px; height: 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }
.cs-roleHint { display: flex; align-items: center; gap: 10px; margin-top: 12px; padding: 0 2px; }
.cs-roleHintMain { flex: 1; min-width: 0; }
.cs-roleHintName { color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
.cs-roleHintDesc { margin-top: 2px; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.55; text-overflow: ellipsis; white-space: nowrap; }
.cs-roleHintSkills { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px 10px; max-width: 55%; }
.cs-composerNote { display: flex; flex-wrap: wrap; gap: 6px 24px; margin-top: 10px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-composerNote strong { color: var(--cs-text); font-weight: 500; }

.cs-waitingStrip { display: flex; align-items: center; gap: 11px; margin: 18px 0 0; padding: 12px 14px; border: 1px solid var(--cs-border); border-left: 2px solid var(--cs-ink); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 64%, transparent); }
.cs-waitingIcon { display: inline-flex; color: var(--cs-muted); }
.cs-waitingText { flex: 1; min-width: 0; }
.cs-waitingTitle { color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
.cs-waitingSub { margin-top: 2px; overflow: hidden; color: var(--cs-muted); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }

.cs-briefArea { margin-top: 2px; }
.cs-briefTabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.cs-briefTab { padding: 5px 10px; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-muted); font-size: 12px; }
.cs-briefTab--active { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); }
.cs-briefReview { margin: 12px 0 22px; padding: 24px 26px; border: 1px solid var(--cs-ink); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 82%, transparent); }
.cs-briefTop { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; margin-bottom: 18px; }
.cs-briefIntro { min-width: 0; }
.cs-briefTitle { margin-top: 6px; font-size: 26px; font-weight: 420; line-height: 1.2; letter-spacing: -.025em; }
.cs-briefSub { max-width: 640px; margin-top: 8px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.65; }
.cs-briefWho { display: flex; align-items: center; gap: 9px; flex: 0 0 auto; max-width: 280px; }
.cs-briefRoleName { color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
.cs-briefChannels { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 3px; }
.cs-briefReview .cs-field { margin-top: 12px; }
.cs-briefTitleInput { font-size: 15px; font-weight: 500; }
.cs-briefEditor { min-height: 380px; resize: vertical; font-size: 13.5px; line-height: 1.75; }
.cs-briefIdea { margin-top: 12px; color: var(--cs-muted); font-size: 12px; }
.cs-briefIdea summary { width: fit-content; cursor: pointer; }
.cs-briefIdea p { max-width: 900px; margin: 8px 0 0; color: var(--cs-text); font-size: 12.5px; line-height: 1.7; white-space: pre-wrap; }
.cs-briefFoot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--cs-border); }
.cs-briefHint { flex: 1; min-width: 220px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-briefActions { display: flex; flex-wrap: wrap; gap: 8px; }

.cs-recent { margin-top: 30px; }
.cs-sectionMeta { color: var(--cs-muted); font-size: 12px; }
.cs-sessionList { display: flex; flex-direction: column; margin-top: 8px; border-top: 1px solid var(--cs-text); }
.cs-sessionRow { display: flex; align-items: center; gap: 12px; padding: 14px 2px; border-bottom: 1px solid var(--cs-border); }
.cs-sessionMain { flex: 1; min-width: 0; }
.cs-sessionTitleRow { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.cs-sessionTitle { color: var(--cs-text); font-size: 13.5px; font-weight: 500; line-height: 1.45; }
.cs-sessionMeta { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 4px; color: var(--cs-muted); font-size: 12px; }
.cs-sessionActions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; flex: 0 0 auto; max-width: 360px; }

@media (max-width: 1120px) {
  .cs-board { grid-template-columns: repeat(5, minmax(210px, 1fr)); overflow-x: auto; padding-bottom: 6px; }
  .cs-assetGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-skillLayout { grid-template-columns: 230px minmax(0, 1fr); gap: 20px; }
  .cs-channelGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 860px) {
  .cs-kpiRow { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-kpi:nth-child(2) { border-right: 0; }
  .cs-kpi:nth-child(n+3) { border-top: 1px solid var(--cs-border); }
  .cs-overviewFooter { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .cs-assetGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-contentControls { width: 100%; margin-left: 0; }
  .cs-channelFilter { flex: 1; }
  .cs-compareGrid, .cs-judgeReasons { grid-template-columns: minmax(0, 1fr); }
  .cs-compareControls { align-items: stretch; flex-direction: column; }
  .cs-roleGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-skillLayout { grid-template-columns: minmax(0, 1fr); }
  .cs-skillList { max-height: 320px; overflow-y: auto; }
  .cs-skillFolder { grid-template-columns: minmax(0, 1fr); }
  .cs-skillTree { min-height: 0; }
  .cs-skillFolder .cs-skillReadonly { min-height: 260px; }
  .cs-channelGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-briefTop { flex-direction: column; }
  .cs-briefWho { max-width: none; }
  .cs-sessionRow { align-items: flex-start; flex-direction: column; }
  .cs-sessionActions { justify-content: flex-start; max-width: none; }
}
@media (max-width: 620px) {
  .cs-composerBar { align-items: stretch; flex-direction: column; }
  .cs-briefReview { padding: 18px 16px; }
  .cs-skillFileKind { display: none; }
  .cs-skillContentHead { align-items: flex-start; flex-direction: column; }
  .cs-briefFoot { align-items: stretch; flex-direction: column; }
  .cs-briefActions .cs-btn { flex: 1 1 auto; }
  .cs-modal { width: 100%; }
  .cs-compareGrid, .cs-judgeReasons { grid-template-columns: minmax(0, 1fr); }
  .cs-compareControls { align-items: stretch; flex-direction: column; }
}

/* v0.4 \u2014 quiet UI. Copy is kept only where it carries state, action or content. */
.cs-topbar { justify-content: flex-end; }
.cs-topMeta { min-height: 34px; }
.cs-navBadge { gap: 0; font-variant-numeric: tabular-nums; }

.cs-viewHead { align-items: center; margin-bottom: 24px; }
.cs-roleCard { padding: 18px 0 20px; }
.cs-roleHead { gap: 12px; align-items: center; }
.cs-roleTitle { flex: 1; }
.cs-roleBrief { margin-top: 4px; color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
.cs-iconBtn.cs-roleEdit { width: 32px; height: 32px; margin-left: auto; border: 1px solid var(--cs-border); border-radius: 50%; color: var(--cs-text); }
.cs-iconBtn.cs-roleEdit:hover { border-color: var(--cs-text); background: var(--cs-surface); }

.cs-composer { margin-top: 20px; }
.cs-composerIcon { display: inline-flex; align-items: center; flex: 0 0 auto; color: var(--cs-muted); }
.cs-composerInput { min-height: 120px; }
.cs-composerBar { padding-top: 12px; }

.cs-briefTop { margin-bottom: 10px; }
.cs-briefWho { flex: 0 1 auto; flex-wrap: wrap; max-width: none; gap: 8px; }
.cs-briefChannels { margin-top: 0; }
.cs-briefEditor { min-height: 320px; }
.cs-briefFoot { justify-content: flex-end; }
.cs-recent { margin-top: 28px; }

.cs-skillItem { align-items: center; }
.cs-skillSummary { display: -webkit-box; max-width: 68ch; margin-top: 7px; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.cs-editorMeta { gap: 10px; margin-top: 12px; }
.cs-skillContentHead { margin-top: 24px; }
.cs-skillContentHead .cs-sectionLabel { padding-bottom: 9px; font-size: 16px; }
.cs-skillTree { min-height: 0; }
.cs-skillFolder .cs-skillReadonly { min-height: 360px; }

.cs-engineRow { display: flex; align-items: center; gap: 14px; padding: 17px 0; border-top: 1px solid var(--cs-text); border-bottom: 1px solid var(--cs-border); }
.cs-engineRowText { flex: 1; min-width: 0; }
.cs-engineRow .cs-sectionLabel { padding-bottom: 0; border-bottom: 0; font-size: 16px; line-height: 1.3; }
.cs-engineRow .cs-engineMeta { margin-top: 4px; font-size: 12px; }
.cs-engineRow > .cs-btn { flex: 0 0 auto; }
.cs-capSection { margin-top: 28px; }
.cs-channelCard { padding-bottom: 20px; }
.cs-channelContext { display: -webkit-box; margin-top: 10px; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-height: 1.65; }

@media (max-width: 860px) {
  .cs-viewHead { align-items: flex-start; }
  .cs-skillFolder .cs-skillReadonly { min-height: 260px; }
}
@media (max-width: 620px) {
  .cs-briefWho { align-items: flex-start; }
  .cs-engineRow { align-items: flex-start; }
  .cs-skillContentHead { align-items: flex-start; }
}

/* v0.5 \u2014 attachments, upload and creation lifecycle. */
.cs-fileInput { display: none; }
.cs-composerTop { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.cs-quietBtn { padding: 3px 5px; border: 0; border-radius: 2px; background: transparent; color: var(--cs-muted); font-size: 12px; cursor: pointer; }
.cs-quietBtn:hover:not(:disabled) { color: var(--cs-text); text-decoration: underline; }
.cs-quietBtn:disabled { opacity: .4; cursor: not-allowed; }
.cs-composerAttachments { display: flex; flex-direction: column; gap: 8px; margin: 12px 0 2px; }
.cs-attachmentList { display: flex; flex-wrap: wrap; gap: 8px; }
.cs-attachmentChip { display: inline-flex; align-items: center; gap: 8px; max-width: min(100%, 340px); padding: 7px 7px 7px 10px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); }
.cs-attachmentIcon { display: inline-flex; flex: 0 0 auto; color: var(--cs-muted); }
.cs-attachmentText { display: flex; flex-direction: column; min-width: 0; line-height: 1.35; }
.cs-attachmentName { overflow: hidden; color: var(--cs-text); font-size: 12.5px; font-weight: 520; text-overflow: ellipsis; white-space: nowrap; }
.cs-attachmentMeta { color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
.cs-attachmentRemove { display: inline-grid; place-items: center; width: 22px; height: 22px; flex: 0 0 22px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--cs-muted); cursor: pointer; }
.cs-attachmentRemove:hover:not(:disabled) { background: var(--cs-surface2); color: var(--cs-text); }
.cs-attachmentRemove:disabled { opacity: .4; cursor: not-allowed; }
.cs-attachmentUploading { display: inline-flex; align-items: center; gap: 8px; color: var(--cs-muted); font-size: 12px; }
.cs-attachBtn { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 4px 9px; border: 1px dashed var(--cs-border-strong); border-radius: 2px; background: transparent; color: var(--cs-text); font-size: 12.5px; cursor: pointer; }
.cs-attachBtn:hover:not(:disabled) { border-style: solid; background: var(--cs-surface2); }
.cs-attachBtn:disabled { opacity: .4; cursor: not-allowed; }
.cs-composerActions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; flex: 0 0 auto; }
.cs-draftSave { min-height: 38px; white-space: nowrap; }
.cs-uploadError { padding: 8px 10px; border: 1px solid color-mix(in srgb, var(--cs-error) 38%, var(--cs-border)); border-radius: 2px; color: var(--cs-error); font-size: 12px; line-height: 1.55; }
.cs-briefFiles { display: flex; flex-wrap: wrap; gap: 7px; margin: 10px 0 2px; }
.cs-briefFile { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 5px 9px; border: 1px solid var(--cs-border); border-radius: 2px; color: var(--cs-text); font-size: 12px; overflow-wrap: anywhere; }
.cs-recordHead { align-items: center; flex-wrap: wrap; }
.cs-recordFilters { display: inline-flex; align-items: center; gap: 2px; }
.cs-recordFilter { display: inline-flex; align-items: center; gap: 5px; padding: 5px 8px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--cs-muted); font-size: 12px; cursor: pointer; }
.cs-recordFilter:hover { color: var(--cs-text); }
.cs-recordFilter--active { border-bottom-color: var(--cs-text); color: var(--cs-text); }
.cs-recordCount { color: inherit; font-size: 11px; font-variant-numeric: tabular-nums; opacity: .72; }
.cs-recordEmpty { padding: 16px 2px; border-bottom: 1px solid var(--cs-border); color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; }
.cs-sessionActions { align-items: center; max-width: 480px; }
.cs-iconBtn.cs-sessionIconBtn { width: 28px; height: 28px; flex: 0 0 28px; border-radius: 50%; color: var(--cs-text); }
.cs-iconBtn.cs-sessionIconBtn:hover:not(:disabled) { border-color: var(--cs-text); background: var(--cs-surface); }
.cs-iconBtn.cs-sessionIconBtn:disabled { opacity: .35; cursor: not-allowed; }
.cs-sessionAttachmentCount { display: inline-flex; align-items: center; gap: 3px; color: var(--cs-muted); }

.cs-skillPicker { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; max-height: 310px; overflow-y: auto; padding: 2px; }
.cs-skillPick { display: flex; align-items: flex-start; gap: 9px; padding: 10px 11px; border: 1px solid var(--cs-border); border-radius: 2px; background: transparent; color: var(--cs-text); cursor: pointer; transition: border-color .15s, background .15s; }
.cs-skillPick:hover { border-color: var(--cs-border-strong); }
.cs-skillPick--active { border-color: var(--cs-ink-bone); background: rgba(233, 235, 223, .04); box-shadow: inset 0 -2px 0 var(--cs-ink-bone); }
.cs-skillPick input { flex: 0 0 auto; margin: 3px 0 0; accent-color: var(--cs-text); }
.cs-skillPickBody { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; }
.cs-skillPickHead { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; }
.cs-skillPickName { color: var(--cs-text); font-size: 13px; font-weight: 600; line-height: 1.4; }
.cs-skillPickVersion { color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
.cs-skillPickDraft { color: var(--cs-warn); font-size: 11px; white-space: nowrap; }
.cs-skillPickDesc { display: -webkit-box; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.55; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.cs-skillPickMeta { color: var(--cs-muted); font-size: 11px; line-height: 1.4; opacity: .8; }

.cs-uploadHint { margin: 0; color: var(--cs-muted); font-size: 12.5px; line-height: 1.65; }
.cs-uploadChoices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.cs-uploadChoice { display: flex; align-items: center; gap: 12px; padding: 15px 14px; border: 1px dashed var(--cs-border-strong); border-radius: 2px; background: transparent; color: var(--cs-text); text-align: left; cursor: pointer; transition: border-color .15s, background .15s; }
.cs-uploadChoice:hover:not(:disabled) { border-style: solid; border-color: var(--cs-text); background: rgba(233, 235, 223, .05); }
.cs-uploadChoice:disabled { opacity: .45; cursor: not-allowed; }
.cs-uploadChoiceIcon { display: inline-grid; place-items: center; width: 36px; height: 36px; flex: 0 0 36px; border: 1px solid var(--cs-border); border-radius: 50%; }
.cs-uploadChoiceText { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.cs-uploadChoiceTitle { font-size: 13px; font-weight: 560; line-height: 1.35; }
.cs-uploadChoiceMeta { color: var(--cs-muted); font-size: 11px; line-height: 1.35; }

@media (max-width: 860px) {
  .cs-skillPicker { grid-template-columns: minmax(0, 1fr); max-height: 300px; }
}
@media (max-width: 620px) {
  .cs-composerActions { width: 100%; }
  .cs-draftSave { flex: 0 0 auto; }
  .cs-composerActions .cs-composerSend { flex: 1 1 auto; justify-content: center; }
  .cs-recordHead { align-items: flex-start; flex-direction: column; }
  .cs-uploadChoices { grid-template-columns: minmax(0, 1fr); }
  .cs-skillPicker { max-height: 42vh; }
}

/* ============================================================
   v0.6 \u2014 warm paper & moss ink
   One intentional layer for type, rhythm, surfaces and controls.
   ============================================================ */
.cs-shell .cs-surface { min-width: 0; border: 1px solid var(--cs-border); border-radius: 14px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-shell {
  font-family: var(--cs-font-ui);
  background-color: var(--cs-bg);
  background-image:
    radial-gradient(920px 540px at 86% -12%, rgba(255, 253, 245, .92), transparent 62%),
    radial-gradient(760px 540px at -8% 108%, rgba(197, 208, 189, .28), transparent 64%),
    linear-gradient(rgba(27, 31, 26, .028) 1px, transparent 1px),
    linear-gradient(90deg, rgba(27, 31, 26, .028) 1px, transparent 1px);
  background-size: auto, auto, 80px 80px, 80px 80px;
  font-size: 14px;
  line-height: 1.55;
  text-rendering: optimizeLegibility;
}
.cs-shell .cs-sidebar {
  flex: 0 0 220px;
  width: 220px;
  padding: 24px 16px 18px;
  border-right: 1px solid rgba(0, 0, 0, .22);
  background: linear-gradient(180deg, #1f251f 0%, #191e19 100%);
  color: var(--cs-ink-bone);
}
.cs-shell .cs-brand { gap: 11px; padding: 0 4px; }
.cs-shell .cs-brandMark { width: 34px; height: 34px; flex-basis: 34px; background: var(--cs-ink-bone); color: var(--cs-ink); box-shadow: 0 2px 12px rgba(0, 0, 0, .16); }
.cs-shell .cs-brandTitle { color: var(--cs-ink-bone); font-family: var(--cs-font-display); font-size: 17px; font-weight: 400; letter-spacing: .045em; }
.cs-shell .cs-brand:hover .cs-brandTitle { color: var(--cs-ink-bone); }
.cs-shell .cs-nav { gap: 3px; margin-top: 32px; }
.cs-shell .cs-navItem { gap: 11px; min-height: 42px; padding: 10px 12px; border: 1px solid transparent; border-radius: 10px; color: var(--cs-ink-muted); font-size: 13px; font-weight: 450; transition: background .16s, color .16s, border-color .16s; }
.cs-shell .cs-navItem:hover { background: rgba(236, 236, 226, .055); color: var(--cs-ink-bone); }
.cs-shell .cs-navItem--active, .cs-shell .cs-navItem--active:hover { border-color: rgba(236, 236, 226, .1); background: rgba(236, 236, 226, .105); color: var(--cs-ink-bone); font-weight: 600; }
.cs-shell .cs-navIcon { display: inline-flex; align-items: center; justify-content: center; opacity: .9; }
.cs-shell .cs-navItem--active .cs-navIcon { color: #d9e5d6; }
.cs-shell .cs-navBadge { display: inline-grid; place-items: center; min-width: 20px; height: 20px; margin-left: auto; padding: 0 6px; border: 1px solid rgba(236, 236, 226, .14); border-radius: 999px; background: rgba(236, 236, 226, .1); color: var(--cs-ink-bone); font-size: 10.5px; font-weight: 550; font-variant-numeric: tabular-nums; }

.cs-shell .cs-topbar { min-height: 46px; padding: 14px 40px 0; }
.cs-shell .cs-refreshBtn { width: 34px; height: 34px; border: 1px solid var(--cs-border); border-radius: 10px; background: color-mix(in srgb, var(--cs-surface) 52%, transparent); color: var(--cs-muted); }
.cs-shell .cs-refreshBtn:hover { border-color: var(--cs-border-strong); background: var(--cs-surface); color: var(--cs-text); }
.cs-shell .cs-scroll { padding: 2px 40px 72px; scrollbar-color: color-mix(in srgb, var(--cs-text) 22%, transparent) transparent; }
.cs-shell .cs-page { max-width: 1180px; padding-bottom: 24px; }
.cs-shell .cs-page.cs-createPage { max-width: 1000px; }
.cs-shell .cs-page.cs-configPage { max-width: 1040px; }

.cs-shell .cs-viewHead { align-items: flex-end; gap: 24px; margin-bottom: 28px; }
.cs-shell .cs-viewTitleBlock { display: flex; flex-direction: column; min-width: 0; }
.cs-shell .cs-viewTitle { color: var(--cs-text); font-family: var(--cs-font-display); font-size: clamp(30px, 3vw, 38px); font-weight: 400; line-height: 1.1; letter-spacing: -.012em; }
.cs-shell .cs-viewSub { max-width: 60ch; margin-top: 9px; color: var(--cs-muted); font-size: 13px; line-height: 1.65; letter-spacing: .006em; }
.cs-shell .cs-headActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.cs-shell .cs-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 40px; padding: 0 16px; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface); color: var(--cs-text); font-family: var(--cs-font-ui); font-size: 13px; font-weight: 550; line-height: 1.2; letter-spacing: .005em; box-shadow: none; text-decoration: none; white-space: nowrap; transition: background .16s ease, border-color .16s ease, color .16s ease, transform .16s ease, box-shadow .16s ease, opacity .16s ease; }
.cs-shell .cs-btn:hover:not(:disabled) { border-color: var(--cs-border-strong); background: color-mix(in srgb, var(--cs-surface) 80%, #ffffff); transform: translateY(-1px); }
.cs-shell .cs-btn:active:not(:disabled) { transform: translateY(0); }
.cs-shell .cs-btn--primary { border-color: var(--cs-brand); background: var(--cs-brand); color: var(--cs-on-brand); box-shadow: 0 8px 20px -12px color-mix(in srgb, var(--cs-brand) 74%, transparent); }
.cs-shell .cs-btn--primary:hover:not(:disabled) { border-color: #1d3829; background: #1d3829; color: var(--cs-on-brand); box-shadow: 0 10px 24px -14px color-mix(in srgb, var(--cs-brand) 82%, transparent); }
.cs-shell .cs-btn--sm { min-height: 34px; padding: 0 12px; border-radius: 9px; font-size: 12.5px; }
.cs-shell .cs-btn--iconOnly { width: 40px; padding: 0; }
.cs-shell .cs-btn--subtle { border-color: transparent; background: transparent; color: var(--cs-muted); }
.cs-shell .cs-btn--subtle:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-brand) 7%, transparent); color: var(--cs-text); }
.cs-shell .cs-btn--danger { border-color: color-mix(in srgb, var(--cs-error) 30%, var(--cs-border)); background: transparent; color: var(--cs-error); }
.cs-shell .cs-btn--danger:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-error) 55%, var(--cs-border)); background: color-mix(in srgb, var(--cs-error) 7%, var(--cs-surface)); color: var(--cs-error); }
.cs-shell .cs-btn:disabled { opacity: .45; box-shadow: none; cursor: not-allowed; transform: none; }
.cs-shell .cs-btn .cs-spinner { border-color: color-mix(in srgb, currentColor 28%, transparent); border-top-color: currentColor; }
.cs-shell .cs-iconBtn, .cs-shell .cs-iconButton { display: inline-grid; place-items: center; width: 36px; height: 36px; min-height: 0; padding: 0; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--cs-muted); transition: background .16s, border-color .16s, color .16s; }
.cs-shell .cs-iconBtn:hover, .cs-shell .cs-iconButton:hover { border-color: color-mix(in srgb, var(--cs-brand) 16%, transparent); background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-shell .cs-channelHeadActions .cs-iconButton, .cs-shell .cs-channelActions .cs-iconButton { width: 32px; height: 32px; border-radius: 9px; }
.cs-shell .cs-channelActions .cs-iconButton[aria-label^="\u5220\u9664"]:hover { border-color: color-mix(in srgb, var(--cs-error) 18%, transparent); background: color-mix(in srgb, var(--cs-error) 8%, transparent); color: var(--cs-error); }
.cs-shell .cs-iconBtn:disabled, .cs-shell .cs-iconButton:disabled { opacity: .32; cursor: not-allowed; }

.cs-shell .cs-input, .cs-shell .cs-textarea, .cs-shell .cs-select { border: 1px solid var(--cs-border); border-radius: 10px; background: color-mix(in srgb, var(--cs-surface) 78%, var(--cs-bg)); color: var(--cs-text); font-family: var(--cs-font-ui); font-size: 13.5px; line-height: 1.65; transition: border-color .16s, box-shadow .16s, background .16s; }
.cs-shell .cs-input { width: 100%; height: 42px; padding: 9px 12px; }
.cs-shell .cs-textarea { width: 100%; min-height: 100px; padding: 11px 12px; resize: vertical; }
.cs-shell .cs-select { width: 100%; height: 42px; padding: 8px 12px; }
.cs-shell .cs-input:hover, .cs-shell .cs-textarea:hover, .cs-shell .cs-select:hover { border-color: var(--cs-border-strong); }
.cs-shell .cs-input:focus, .cs-shell .cs-textarea:focus, .cs-shell .cs-select:focus { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); background: var(--cs-surface); box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
.cs-shell .cs-input::placeholder, .cs-shell .cs-textarea::placeholder { color: color-mix(in srgb, var(--cs-muted) 72%, transparent); }
.cs-shell .cs-field { gap: 7px; }
.cs-shell .cs-fieldLabel { color: var(--cs-muted); font-size: 12px; font-weight: 600; letter-spacing: .012em; }
.cs-shell .cs-fieldHint { color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }

.cs-shell .cs-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border: 1px solid transparent; border-radius: 999px; background: color-mix(in srgb, var(--cs-idle) 11%, transparent); color: var(--cs-muted); font-size: 11.5px; font-weight: 600; line-height: 1.35; letter-spacing: .004em; white-space: nowrap; }
.cs-shell .cs-badge::before { width: 5px; height: 5px; flex: 0 0 5px; border-radius: 50%; background: currentColor; content: ""; opacity: .85; }
.cs-shell .cs-badge--neutral { background: color-mix(in srgb, var(--cs-idle) 11%, transparent); color: var(--cs-muted); }
.cs-shell .cs-badge--brand { background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-shell .cs-badge--info { background: color-mix(in srgb, var(--cs-blue) 13%, transparent); color: var(--cs-blue); }
.cs-shell .cs-badge--success { background: color-mix(in srgb, var(--cs-success) 11%, transparent); color: var(--cs-success); }
.cs-shell .cs-badge--warning { background: color-mix(in srgb, var(--cs-warn) 12%, transparent); color: var(--cs-warn); }
.cs-shell .cs-badge--danger { background: color-mix(in srgb, var(--cs-error) 11%, transparent); color: var(--cs-error); }
.cs-shell .cs-chip { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 4px 10px; border: 1px solid color-mix(in srgb, var(--cs-border) 88%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 36%, transparent); color: var(--cs-text); font-size: 11.5px; line-height: 1.35; white-space: nowrap; }
.cs-shell .cs-chip--sm { padding: 3px 8px; font-size: 11px; }
.cs-shell .cs-chipIcon { width: 6px; height: 6px; flex: 0 0 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }

.cs-shell .cs-createModes { display: inline-flex; align-items: center; gap: 2px; margin: 0 0 18px; padding: 4px; border: 1px solid var(--cs-border); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 44%, transparent); }
.cs-shell .cs-createMode { display: inline-flex; align-items: center; gap: 8px; min-height: 34px; padding: 0 16px; border: 0; border-radius: 999px; background: transparent; color: var(--cs-muted); font-size: 12.5px; font-weight: 550; }
.cs-shell .cs-createMode:hover { color: var(--cs-text); }
.cs-shell .cs-createMode--active, .cs-shell .cs-createMode--active:hover { background: var(--cs-surface); color: var(--cs-text); box-shadow: 0 1px 2px rgba(23, 30, 24, .08), inset 0 0 0 1px color-mix(in srgb, var(--cs-border) 86%, transparent); }
.cs-shell .cs-createModeCount { display: inline-grid; place-items: center; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 10.5px; font-weight: 650; font-variant-numeric: tabular-nums; }

.cs-shell .cs-composer { position: relative; margin-top: 0; padding: 20px 24px 20px; border: 1px solid color-mix(in srgb, var(--cs-border) 92%, var(--cs-text) 8%); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); transition: border-color .18s, box-shadow .18s; }
.cs-shell .cs-composer:focus-within { border-color: color-mix(in srgb, var(--cs-brand) 40%, var(--cs-border)); box-shadow: 0 0 0 4px color-mix(in srgb, var(--cs-brand) 6%, transparent), var(--cs-shadow-soft); }
.cs-shell .cs-composerTop { align-items: center; gap: 8px; margin-bottom: 8px; }
.cs-shell .cs-quietBtn { min-height: 28px; padding: 0 9px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--cs-muted); font-size: 12px; }
.cs-shell .cs-quietBtn:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-bg) 54%, transparent); color: var(--cs-text); text-decoration: none; }
.cs-shell .cs-composerInput { display: block; width: 100%; min-height: 104px; padding: 2px 0 6px; border: 0; border-radius: 0; background: transparent; color: var(--cs-text); font-family: var(--cs-font-ui); font-size: 16.5px; line-height: 1.75; letter-spacing: .002em; resize: vertical; outline: none; box-shadow: none; }
.cs-shell .cs-composerInput::placeholder { color: color-mix(in srgb, var(--cs-muted) 72%, transparent); }
.cs-shell .cs-composerInput:focus, .cs-shell .cs-composerInput:focus-visible { border: 0; background: transparent; outline: none; box-shadow: none; }
.cs-shell .cs-composerAttachments { gap: 8px; margin: 6px 0 2px; }
.cs-shell .cs-attachmentChip { gap: 8px; max-width: min(100%, 320px); padding: 6px 6px 6px 10px; border: 1px solid var(--cs-border); border-radius: 10px; background: color-mix(in srgb, var(--cs-bg) 42%, var(--cs-surface)); }
.cs-shell .cs-attachmentIcon { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; background: var(--cs-surface); color: var(--cs-muted); }
.cs-shell .cs-attachmentName { font-size: 12.5px; font-weight: 550; }
.cs-shell .cs-attachmentMeta { color: var(--cs-muted); font-size: 10.5px; }
.cs-shell .cs-attachmentRemove { width: 24px; height: 24px; border-radius: 7px; }
.cs-shell .cs-attachmentRemove:hover:not(:disabled) { background: var(--cs-surface2); color: var(--cs-text); }
.cs-shell .cs-uploadError { padding: 9px 12px; border: 1px solid color-mix(in srgb, var(--cs-error) 30%, var(--cs-border)); border-radius: 10px; background: color-mix(in srgb, var(--cs-error) 6%, var(--cs-surface)); color: var(--cs-error); font-size: 12px; line-height: 1.55; }
.cs-shell .cs-composerBar { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 14px 20px; margin-top: 12px; padding-top: 16px; border-top: 1px solid var(--cs-border); }
.cs-shell .cs-composerControls { display: flex; align-items: flex-end; flex-wrap: wrap; flex: 1 1 520px; min-width: 0; gap: 10px 18px; }
.cs-shell .cs-composerField { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; }
.cs-shell .cs-composerLabel { display: inline-flex; align-items: center; gap: 5px; color: var(--cs-muted); font-size: 11px; font-weight: 600; line-height: 1.2; letter-spacing: .045em; text-transform: uppercase; white-space: nowrap; }
.cs-shell .cs-composerSelect { width: auto; height: 36px; min-height: 36px; min-width: 174px; max-width: 240px; padding: 0 30px 0 12px; border: 1px solid var(--cs-border); border-radius: 10px; background-color: var(--cs-surface); color: var(--cs-text); font-size: 13px; font-weight: 500; box-shadow: none; }
.cs-shell .cs-composerSelect:hover { border-color: var(--cs-border-strong); }
.cs-shell .cs-composerSelect:focus { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
.cs-shell .cs-channelPicker { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.cs-shell .cs-channelPick { display: inline-flex; align-items: center; gap: 7px; min-height: 36px; padding: 0 13px; border: 1px solid var(--cs-border); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface) 55%, var(--cs-bg)); color: var(--cs-muted); font-size: 12.5px; font-weight: 500; line-height: 1; white-space: nowrap; transition: background .16s, border-color .16s, color .16s; }
.cs-shell .cs-channelPick:hover { border-color: var(--cs-border-strong); background: var(--cs-surface); color: var(--cs-text); }
.cs-shell .cs-channelPick--active, .cs-shell .cs-channelPick--active:hover { border-color: var(--cs-brand); background: var(--cs-brand); color: var(--cs-on-brand); }
.cs-shell .cs-channelDot { width: 6px; height: 6px; flex: 0 0 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); opacity: .95; }
.cs-shell .cs-channelPick--active .cs-channelDot { background: currentColor; opacity: .75; }
.cs-shell .cs-attachBtn { display: inline-flex; align-items: center; justify-content: center; align-self: flex-end; gap: 6px; height: 36px; min-height: 36px; padding: 0 12px; border: 1px solid var(--cs-border); border-radius: 10px; background: transparent; color: var(--cs-text); font-size: 12.5px; font-weight: 500; white-space: nowrap; }
.cs-shell .cs-attachBtn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-brand) 28%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 7%, var(--cs-surface)); color: var(--cs-brand); }
.cs-shell .cs-attachBtn:disabled { opacity: .42; cursor: not-allowed; }
.cs-shell .cs-composerActions { display: flex; align-items: center; justify-content: flex-end; flex: 0 0 auto; flex-wrap: wrap; gap: 6px; }
.cs-shell .cs-draftSave { min-height: 40px; border-color: transparent; background: transparent; color: var(--cs-muted); box-shadow: none; font-weight: 500; }
.cs-shell .cs-draftSave:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-bg) 58%, transparent); color: var(--cs-text); }
.cs-shell .cs-composerSend { min-height: 40px; padding: 0 18px; font-size: 13px; font-weight: 600; }
.cs-shell .cs-inlineNotice { display: flex; align-items: center; gap: 10px; margin: 14px 0; padding: 10px 14px; border: 1px solid var(--cs-border); border-left: 3px solid var(--cs-muted); border-radius: 10px; background: color-mix(in srgb, var(--cs-surface) 70%, transparent); color: var(--cs-text); font-size: 12.5px; line-height: 1.55; }
.cs-shell .cs-inlineNotice--warn { border-color: color-mix(in srgb, var(--cs-warn) 22%, var(--cs-border)); border-left-color: var(--cs-warn); background: color-mix(in srgb, var(--cs-warn) 5%, var(--cs-surface)); color: var(--cs-warn); }
.cs-shell .cs-waitingStrip { display: flex; align-items: center; gap: 11px; margin: 0 0 16px; padding: 12px 14px; border: 1px solid var(--cs-border); border-left: 3px solid var(--cs-brand); border-radius: 12px; background: color-mix(in srgb, var(--cs-surface) 72%, var(--cs-bg)); box-shadow: var(--cs-shadow-soft); }
.cs-shell .cs-waitingIcon { display: inline-grid; place-items: center; width: 30px; height: 30px; flex: 0 0 30px; border-radius: 9px; background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-shell .cs-waitingTitle { color: var(--cs-text); font-size: 12.5px; font-weight: 550; }

.cs-shell .cs-briefArea { margin-top: 0; }
.cs-shell .cs-briefTabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.cs-shell .cs-briefTab { padding: 6px 13px; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-muted); font-size: 12px; }
.cs-shell .cs-briefTab:hover { border-color: var(--cs-border-strong); color: var(--cs-text); }
.cs-shell .cs-briefTab--active, .cs-shell .cs-briefTab--active:hover { border-color: var(--cs-brand); background: var(--cs-brand); color: var(--cs-on-brand); }
.cs-shell .cs-briefReview { margin: 0 0 26px; padding: 24px 28px 20px; border: 1px solid color-mix(in srgb, var(--cs-brand) 24%, var(--cs-border)); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-shell .cs-briefTop { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; margin-bottom: 12px; }
.cs-shell .cs-briefWho { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; flex: 0 1 auto; max-width: none; }
.cs-shell .cs-briefRoleName { color: var(--cs-text); font-size: 12.5px; font-weight: 600; }
.cs-shell .cs-briefChannels { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 0; }
.cs-shell .cs-briefReview .cs-field { gap: 0; margin: 0; }
.cs-shell .cs-briefTitleInput { width: 100%; height: auto; margin-bottom: 14px; padding: 4px 2px 12px; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; color: var(--cs-text); font-family: var(--cs-font-display); font-size: clamp(24px, 2.4vw, 30px); font-weight: 400; line-height: 1.3; letter-spacing: -.015em; box-shadow: none; }
.cs-shell .cs-briefTitleInput:hover { border-bottom-color: var(--cs-border-strong); background: transparent; }
.cs-shell .cs-briefTitleInput:focus { border-bottom-color: var(--cs-brand); background: transparent; box-shadow: 0 0 0 0 transparent; outline: none; }
.cs-shell .cs-briefEditor { min-height: 320px; padding: 16px 18px; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 24%, var(--cs-surface)); color: var(--cs-text); font-family: var(--cs-font-ui); font-size: 13.5px; line-height: 1.85; box-shadow: inset 0 1px 2px rgba(23, 30, 24, .025); resize: vertical; }
.cs-shell .cs-briefEditor:focus { border-color: color-mix(in srgb, var(--cs-brand) 55%, var(--cs-border)); background: var(--cs-surface); box-shadow: 0 0 0 3px var(--cs-brand-soft); }
.cs-shell .cs-briefIdea { margin-top: 14px; color: var(--cs-muted); font-size: 12px; }
.cs-shell .cs-briefIdea summary { width: fit-content; padding: 2px 0; font-weight: 500; cursor: pointer; }
.cs-shell .cs-briefIdea p { max-width: 78ch; margin-top: 9px; padding: 10px 13px; border-left: 2px solid var(--cs-border); border-radius: 0 9px 9px 0; background: color-mix(in srgb, var(--cs-bg) 34%, var(--cs-surface)); color: var(--cs-text); font-size: 12.5px; line-height: 1.75; white-space: pre-wrap; }
.cs-shell .cs-briefFiles { display: flex; flex-wrap: wrap; gap: 7px; margin: 12px 0 0; }
.cs-shell .cs-briefFile { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 5px 10px; border: 1px solid var(--cs-border); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 36%, transparent); color: var(--cs-text); font-size: 11.5px; line-height: 1.4; overflow-wrap: anywhere; }
.cs-shell .cs-briefFoot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 16px; margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--cs-border); }
.cs-shell .cs-briefHint { flex: 1; min-width: 220px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-shell .cs-briefActions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

.cs-shell .cs-recent { margin-top: 36px; }
.cs-shell .cs-sectionHead.cs-recordHead { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px 16px; margin-bottom: 12px; }
.cs-shell .cs-sectionTitle { font-family: var(--cs-font-display); color: var(--cs-text); font-size: 22px; font-weight: 400; line-height: 1.3; letter-spacing: -.012em; }
.cs-shell .cs-recordFilters { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border: 1px solid var(--cs-border); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 44%, transparent); }
.cs-shell .cs-recordFilter { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border: 0; border-bottom: 0; border-radius: 999px; background: transparent; color: var(--cs-muted); font-size: 12px; font-weight: 500; line-height: 1.35; }
.cs-shell .cs-recordFilter:hover { background: color-mix(in srgb, var(--cs-surface) 55%, transparent); color: var(--cs-text); }
.cs-shell .cs-recordFilter--active, .cs-shell .cs-recordFilter--active:hover { border-bottom: 0; background: var(--cs-surface); color: var(--cs-text); font-weight: 600; box-shadow: 0 1px 2px rgba(23, 30, 24, .08), inset 0 0 0 1px color-mix(in srgb, var(--cs-border) 72%, transparent); }
.cs-shell .cs-recordCount { color: inherit; font-size: 10.5px; font-variant-numeric: tabular-nums; opacity: .62; }
.cs-shell .cs-recordFilter--active .cs-recordCount { color: var(--cs-brand); opacity: 1; font-weight: 650; }
.cs-shell .cs-sessionList { display: flex; flex-direction: column; margin-top: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 14px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-shell .cs-sessionRow { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border-bottom: 1px solid var(--cs-border); transition: background .16s; }
.cs-shell .cs-sessionRow:last-child { border-bottom: 0; }
.cs-shell .cs-sessionRow:hover { background: color-mix(in srgb, var(--cs-bg) 30%, var(--cs-surface)); }
.cs-shell .cs-sessionTitle { color: var(--cs-text); font-size: 14px; font-weight: 560; line-height: 1.45; letter-spacing: -.002em; }
.cs-shell .cs-sessionMeta { display: flex; flex-wrap: wrap; gap: 4px 8px; margin-top: 5px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.45; }
.cs-shell .cs-sessionMeta > span + span::before { margin-right: 8px; color: color-mix(in srgb, var(--cs-muted) 52%, transparent); content: "\xB7"; }
.cs-shell .cs-sessionActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; flex: 0 0 auto; gap: 4px; max-width: 480px; }
.cs-shell .cs-sessionActions .cs-btn--sm { min-height: 32px; padding: 0 11px; border-radius: 8px; font-size: 12px; }
.cs-shell .cs-sessionActions .cs-btn:not(.cs-btn--primary):not(.cs-btn--danger) { border-color: transparent; background: transparent; color: var(--cs-muted); }
.cs-shell .cs-sessionActions .cs-btn:not(.cs-btn--primary):not(.cs-btn--danger):hover:not(:disabled) { border-color: var(--cs-border); background: var(--cs-surface); color: var(--cs-text); }
.cs-shell .cs-iconButton.cs-sessionIconBtn { width: 30px; height: 30px; flex: 0 0 30px; border: 1px solid transparent; border-radius: 8px; color: var(--cs-muted); }
.cs-shell .cs-iconButton.cs-sessionIconBtn:hover:not(:disabled) { border-color: var(--cs-border); background: var(--cs-surface); color: var(--cs-text); }
.cs-shell .cs-iconButton.cs-sessionIconBtn:disabled { opacity: .32; }
.cs-shell .cs-recordEmpty { margin-top: 0; padding: 22px 16px; border: 1px dashed var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-surface) 40%, transparent); color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; text-align: center; }

/* Bot cards */
.cs-shell .cs-page.cs-rolesPage, .cs-shell .cs-page.cs-platformsPage { max-width: 1120px; }
.cs-shell .cs-roleGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.cs-shell .cs-roleCard { display: flex; flex-direction: column; min-width: 0; padding: 20px 22px; border: 1px solid var(--cs-border); border-radius: 14px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); transition: border-color .16s, box-shadow .16s, transform .16s; }
.cs-shell .cs-roleCard:hover { border-color: var(--cs-border-strong); box-shadow: 0 2px 3px rgba(23, 30, 24, .04), 0 22px 42px -30px rgba(23, 30, 24, .34); transform: translateY(-1px); }
.cs-shell .cs-roleHead { align-items: center; gap: 13px; }
.cs-shell .cs-roleTitle { flex: 1; min-width: 0; }
.cs-shell .cs-avatar--role, .cs-shell .cs-avatar--big { width: 42px; height: 42px; flex-basis: 42px; border: 1px solid transparent; border-radius: 50%; background: var(--cs-ink); color: var(--cs-ink-bone); font-size: 16px; font-weight: 500; box-shadow: inset 0 -2px 0 var(--cs-tone, var(--cs-ink-border)); }
.cs-shell .cs-roleName { padding-top: 0; color: var(--cs-text); font-family: var(--cs-font-display); font-size: 22px; font-weight: 400; line-height: 1.25; letter-spacing: -.01em; }
.cs-shell .cs-roleBrief { display: -webkit-box; margin-top: 6px; overflow: hidden; color: var(--cs-muted); font-size: 12.5px; line-height: 1.65; white-space: normal; text-overflow: clip; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.cs-shell .cs-roleEdit { flex: 0 0 auto; margin-top: -2px; }

/* Skill list + read-only detail */
.cs-shell .cs-skillLayout { display: grid; grid-template-columns: 256px minmax(0, 1fr); gap: 18px; align-items: start; }
.cs-shell .cs-skillList { display: flex; flex-direction: column; gap: 4px; padding: 8px; border: 1px solid var(--cs-border); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-shell .cs-skillItem { align-items: center; gap: 11px; padding: 9px 10px; border: 1px solid transparent; border-radius: 11px; background: transparent; }
.cs-shell .cs-skillItem:hover { background: color-mix(in srgb, var(--cs-bg) 46%, var(--cs-surface)); }
.cs-shell .cs-skillItem--active, .cs-shell .cs-skillItem--active:hover { padding-left: 10px; border-color: color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 7%, var(--cs-surface)); box-shadow: none; }
.cs-shell .cs-skillIcon { display: inline-grid; place-items: center; width: 32px; height: 32px; flex: 0 0 32px; border: 1px solid var(--cs-border); border-radius: 9px; background: color-mix(in srgb, var(--cs-bg) 34%, var(--cs-surface)); color: var(--cs-muted); }
.cs-shell .cs-skillItem--active .cs-skillIcon { border-color: var(--cs-brand); background: var(--cs-brand); color: var(--cs-on-brand); }
.cs-shell .cs-skillName { font-size: 13.5px; font-weight: 550; line-height: 1.4; }
.cs-shell .cs-skillInfo { min-width: 0; flex: 1; }
.cs-shell .cs-skillDirty { display: inline-block; width: 6px; height: 6px; margin-left: 7px; border-radius: 50%; background: var(--cs-warn); vertical-align: 1px; }
.cs-shell .cs-skillLayout > .cs-card { min-width: 0; padding: 26px 28px 28px; border: 1px solid var(--cs-border); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-shell .cs-editorHeader { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px 20px; flex-wrap: wrap; }
.cs-shell .cs-editorTitle { color: var(--cs-text); font-family: var(--cs-font-display); font-size: 30px; font-weight: 400; line-height: 1.2; letter-spacing: -.015em; }
.cs-shell .cs-skillSummary { max-width: 66ch; margin-top: 7px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
.cs-shell .cs-editorMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
.cs-shell .cs-editorActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 7px; max-width: 390px; }
.cs-shell .cs-editorActions .cs-btn--sm { min-height: 34px; padding: 0 12px; }
.cs-shell .cs-editorActions .cs-iconButton { flex: 0 0 auto; }
.cs-shell .cs-skillContentHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 22px; padding-top: 16px; border-top: 1px solid var(--cs-border); }
.cs-shell .cs-skillContentHead .cs-sectionLabel { padding-bottom: 0; border-bottom: 0; color: var(--cs-muted); font-size: 12.5px; font-weight: 600; letter-spacing: .035em; }
.cs-shell .cs-skillFolder { display: grid; grid-template-columns: 218px minmax(0, 1fr); gap: 12px; align-items: stretch; margin-top: 10px; }
.cs-shell .cs-skillTree { min-height: 0; padding: 10px 8px; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 30%, var(--cs-surface)); font-size: 12px; }
.cs-shell .cs-skillRoot { gap: 6px; padding: 6px 7px 10px; border-bottom: 1px solid var(--cs-border); color: var(--cs-text); font-size: 12px; font-weight: 600; }
.cs-shell .cs-skillRootName { font-size: 11.5px; }
.cs-shell .cs-skillRootCount { margin-left: auto; color: var(--cs-muted); font-size: 10.5px; font-weight: 400; white-space: nowrap; }
.cs-shell .cs-skillGroup { margin-top: 10px; }
.cs-shell .cs-skillGroupName { display: flex; align-items: center; gap: 5px; padding: 4px 7px; color: var(--cs-muted); font-size: 11px; }
.cs-shell .cs-skillFileButton { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 30px; padding: 5px 8px 5px 12px; border: 0; border-left: 0; border-radius: 8px; background: transparent; color: var(--cs-muted); font-size: 11.5px; line-height: 1.45; text-align: left; overflow-wrap: anywhere; }
.cs-shell .cs-skillFileButton:hover { background: var(--cs-surface); color: var(--cs-text); }
.cs-shell .cs-skillFileButton--active, .cs-shell .cs-skillFileButton--active:hover { border-left: 0; border-radius: 8px; background: color-mix(in srgb, var(--cs-brand) 9%, var(--cs-surface)); color: var(--cs-brand); font-weight: 550; box-shadow: inset 2px 0 0 var(--cs-brand); }
.cs-shell .cs-skillFilePane { min-width: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 25%, var(--cs-surface)); }
.cs-shell .cs-skillFilePath { display: flex; align-items: center; gap: 6px; min-height: 38px; padding: 8px 13px; overflow-x: auto; border-bottom: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface2) 38%, var(--cs-bg)); color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; line-height: 1.5; white-space: nowrap; }
.cs-shell .cs-skillFolder .cs-skillReadonly { min-height: 380px; max-height: 460px; margin: 0; padding: 16px 18px; overflow: auto; border: 0; border-radius: 0; background: transparent; color: #2c332c; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12px; line-height: 1.8; white-space: pre-wrap; word-break: break-word; }

/* Platform cards */
.cs-shell .cs-channelGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 0; }
.cs-shell .cs-channelCard { display: flex; flex-direction: column; min-width: 0; min-height: 164px; padding: 20px 22px 22px; border: 1px solid var(--cs-border); border-radius: 14px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); transition: border-color .16s, box-shadow .16s; }
.cs-shell .cs-channelCard:hover { border-color: var(--cs-border-strong); box-shadow: 0 2px 3px rgba(23, 30, 24, .04), 0 22px 42px -30px rgba(23, 30, 24, .34); }
.cs-shell .cs-channelTop { display: flex; align-items: center; flex-wrap: nowrap; gap: 9px; }
.cs-shell .cs-channelTop--compact { flex-wrap: nowrap; }
.cs-shell .cs-channelRuleDot { width: 8px; height: 8px; flex: 0 0 8px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }
.cs-shell .cs-channelName { margin: 0; color: var(--cs-text); font-family: var(--cs-font-display); font-size: 22px; font-weight: 400; line-height: 1.25; letter-spacing: -.01em; white-space: nowrap; }
.cs-shell .cs-channelFormat { flex: 1; min-width: 0; margin-left: 3px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.4; letter-spacing: .01em; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-channelActions { display: flex; align-items: center; flex: 0 0 auto; gap: 2px; margin-left: 4px; }
.cs-shell .cs-channelActions .cs-iconButton { width: 32px; height: 32px; border-radius: 9px; }
.cs-shell .cs-channelContext { display: block; margin: 14px 0 0; overflow: visible; color: var(--cs-text); font-size: 12.5px; line-height: 1.75; white-space: pre-line; -webkit-line-clamp: unset; }

/* Config: one considered settings card instead of an empty rule */
.cs-shell .cs-configSection { display: block; min-width: 0; }
.cs-shell .cs-engineRow { display: flex; align-items: center; gap: 16px; max-width: 720px; padding: 22px 24px; border: 1px solid var(--cs-border); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
.cs-shell .cs-engineMark { display: inline-grid; place-items: center; width: 46px; height: 46px; flex: 0 0 46px; border: 1px solid color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); border-radius: 12px; background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-shell .cs-engineRowText { flex: 1; min-width: 0; }
.cs-shell .cs-engineRow .cs-sectionLabel { padding: 0; border: 0; color: var(--cs-muted); font-size: 11.5px; font-weight: 600; letter-spacing: .04em; }
.cs-shell .cs-engineRow .cs-engineMeta { margin-top: 5px; color: var(--cs-text); font-size: 16px; font-weight: 550; line-height: 1.45; overflow-wrap: anywhere; }
.cs-shell .cs-engineHint { max-width: 52ch; margin-top: 7px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.65; }
.cs-shell .cs-engineRow > .cs-btn { flex: 0 0 auto; }

/* Empty states */
.cs-shell .cs-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 46px 24px; border: 1px dashed var(--cs-border-strong); border-radius: 14px; background: color-mix(in srgb, var(--cs-surface) 45%, transparent); text-align: center; }
.cs-shell .cs-emptyIcon { display: inline-grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface); color: var(--cs-brand); }
.cs-shell .cs-emptyTitle { color: var(--cs-text); font-family: var(--cs-font-display); font-size: 21px; font-weight: 400; letter-spacing: -.01em; }
.cs-shell .cs-emptyText { color: var(--cs-muted); font-size: 12.5px; line-height: 1.65; }

/* Modals: paper sheets, light fields, a stable footer */
.cs-shell .cs-modalBackdrop { background: rgba(19, 24, 19, .46); backdrop-filter: blur(6px); }
.cs-shell .cs-modal {
  --cs-bg: #edece4;
  --cs-overlay: #faf9f4;
  --cs-surface: #faf9f4;
  --cs-surface2: #e7e6dc;
  --cs-text: #1e221d;
  --cs-muted: #6b6e63;
  --cs-border: rgba(27, 31, 26, .13);
  --cs-border-strong: rgba(27, 31, 26, .28);
  --cs-brand: #294a39;
  --cs-on-brand: #f7f6ef;
  --cs-brand-soft: color-mix(in srgb, #294a39 9%, transparent);
  --cs-brand-soft-strong: color-mix(in srgb, #294a39 16%, transparent);
  --cs-success: #2f6048;
  --cs-warn: #8b5a22;
  --cs-error: #a44635;
  --cs-idle: #7e8075;
  --cs-ink: #1e221d;
  --cs-ink-bone: #1e221d;
  --cs-ink-border: rgba(27, 31, 26, .14);
  --cs-ink-muted: #6b6e63;
  --cs-ink-surface: #faf9f4;
  color-scheme: light;
  display: flex;
  flex-direction: column;
  width: min(560px, 100%);
  max-height: min(86vh, 880px);
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--cs-border-strong) 72%, transparent);
  border-radius: 16px;
  background: var(--cs-surface);
  color: var(--cs-text);
  box-shadow: var(--cs-shadow);
}
.cs-shell .cs-modal--wide { width: min(840px, 100%); }
.cs-shell .cs-modalHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 24px 26px 0; }
.cs-shell .cs-modalTitle { color: var(--cs-text); font-family: var(--cs-font-display); font-size: 26px; font-weight: 400; line-height: 1.25; letter-spacing: -.015em; }
.cs-shell .cs-modalSubtitle { margin-top: 6px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; }
.cs-shell .cs-modalClose { display: inline-grid; place-items: center; width: 34px; height: 34px; flex: 0 0 34px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--cs-muted); }
.cs-shell .cs-modalClose:hover { border-color: var(--cs-border); background: color-mix(in srgb, var(--cs-bg) 58%, transparent); color: var(--cs-text); }
.cs-shell .cs-modalForm { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; }
.cs-shell .cs-modalBody { display: flex; flex: 1 1 auto; flex-direction: column; gap: 16px; min-height: 0; padding: 20px 26px 8px; overflow-y: auto; }
.cs-shell .cs-modalFoot { display: flex; flex: 0 0 auto; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: 8px; padding: 16px 26px 20px; border-top: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface) 82%, var(--cs-bg)); }
.cs-shell .cs-confirmText { color: var(--cs-text); font-size: 13px; line-height: 1.75; }
.cs-shell .cs-modal .cs-spinner { border-color: color-mix(in srgb, var(--cs-muted) 24%, transparent); border-top-color: var(--cs-brand); }
.cs-shell .cs-modal .cs-fieldLabel { color: var(--cs-muted); }
.cs-shell .cs-modal .cs-input, .cs-shell .cs-modal .cs-textarea, .cs-shell .cs-modal .cs-select { border-color: var(--cs-border); background: color-mix(in srgb, var(--cs-bg) 38%, var(--cs-surface)); color: var(--cs-text); }
.cs-shell .cs-modal .cs-input::placeholder, .cs-shell .cs-modal .cs-textarea::placeholder { color: color-mix(in srgb, var(--cs-muted) 72%, transparent); }
.cs-shell .cs-modal .cs-input:focus, .cs-shell .cs-modal .cs-textarea:focus, .cs-shell .cs-modal .cs-select:focus { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); background: var(--cs-surface); box-shadow: 0 0 0 3px var(--cs-brand-soft); }
.cs-shell .cs-modalText { color: var(--cs-muted); font-size: 12.5px; line-height: 1.75; }
.cs-shell .cs-formGrid { gap: 12px; }
.cs-shell .cs-choice { display: flex; align-items: flex-start; gap: 9px; padding: 11px 12px; border: 1px solid var(--cs-border); border-radius: 11px; background: color-mix(in srgb, var(--cs-bg) 28%, var(--cs-surface)); cursor: pointer; transition: border-color .16s, background .16s, box-shadow .16s; }
.cs-shell .cs-choice:hover { border-color: var(--cs-border-strong); }
.cs-shell .cs-choice--active, .cs-shell .cs-choice--active:hover { border-color: color-mix(in srgb, var(--cs-brand) 45%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 6%, var(--cs-surface)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cs-brand) 18%, transparent); }
.cs-shell .cs-choice input { margin-top: 3px; accent-color: var(--cs-brand); }
.cs-shell .cs-choiceLabel { font-size: 12.5px; font-weight: 600; }
.cs-shell .cs-choiceDesc { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }

/* Skill picker and upload choices inside modals */
.cs-shell .cs-skillPicker { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; max-height: none; overflow: visible; padding: 4px; }
.cs-shell .cs-skillPick { display: flex; align-items: flex-start; gap: 10px; padding: 12px 13px; border: 1px solid var(--cs-border); border-radius: 11px; background: color-mix(in srgb, var(--cs-bg) 28%, var(--cs-surface)); color: var(--cs-text); cursor: pointer; transition: border-color .16s, background .16s, box-shadow .16s; }
.cs-shell .cs-skillPick:hover { border-color: var(--cs-border-strong); background: var(--cs-surface); }
.cs-shell .cs-skillPick--active { border-color: color-mix(in srgb, var(--cs-brand) 45%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 7%, var(--cs-surface)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cs-brand) 18%, transparent); }
.cs-shell .cs-skillPick input { flex: 0 0 auto; margin: 3px 0 0; accent-color: var(--cs-brand); }
.cs-shell .cs-skillPickName { color: var(--cs-text); font-size: 13px; font-weight: 600; }
.cs-shell .cs-skillPickVersion, .cs-shell .cs-skillPickMeta { color: var(--cs-muted); }
.cs-shell .cs-skillPickDesc { color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
.cs-shell .cs-uploadHint { color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
.cs-shell .cs-uploadChoices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.cs-shell .cs-uploadChoice { display: flex; align-items: center; gap: 12px; padding: 16px; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 28%, var(--cs-surface)); color: var(--cs-text); text-align: left; cursor: pointer; transition: border-color .16s, background .16s; }
.cs-shell .cs-uploadChoice:hover:not(:disabled) { border-style: solid; border-color: color-mix(in srgb, var(--cs-brand) 32%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface)); }
.cs-shell .cs-uploadChoice:disabled { opacity: .42; cursor: not-allowed; }
.cs-shell .cs-uploadChoiceIcon { display: inline-grid; place-items: center; width: 38px; height: 38px; flex: 0 0 38px; border: 1px solid var(--cs-border); border-radius: 11px; background: var(--cs-surface); color: var(--cs-brand); }
.cs-shell .cs-uploadChoiceTitle { font-size: 13px; font-weight: 600; line-height: 1.4; }
.cs-shell .cs-uploadChoiceMeta { color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }

/* Compare + judge */
.cs-shell .cs-compareGrid { gap: 12px; margin-top: 0; }
.cs-shell .cs-compareCard { overflow: hidden; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 32%, var(--cs-surface)); }
.cs-shell .cs-compareHead { border-bottom-color: var(--cs-border); }
.cs-shell .cs-compareLabel { font-size: 12px; font-weight: 600; }
.cs-shell .cs-compareMeta { color: var(--cs-muted); }
.cs-shell .cs-compareOutput { color: var(--cs-text); font-size: 12.5px; line-height: 1.75; }
.cs-shell .cs-compareFoot { border-top-color: var(--cs-border); color: var(--cs-muted); }
.cs-shell .cs-judgePanel { border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 25%, var(--cs-surface)); }
.cs-shell .cs-judgeTitle { font-size: 12.5px; font-weight: 600; }
.cs-shell .cs-judgeSummary { font-size: 12.5px; line-height: 1.75; }
.cs-shell .cs-judgeReasons ul { color: var(--cs-muted); font-size: 11.5px; line-height: 1.65; }

/* Toast and small utility polish */
.cs-shell .cs-toast { border: 1px solid var(--cs-ink-border); border-radius: 12px; background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: var(--cs-shadow); font-size: 13px; }
.cs-shell .cs-loadingTitle { color: var(--cs-text); font-size: 15px; font-weight: 550; }
.cs-shell .cs-loadingText { color: var(--cs-muted); font-size: 12.5px; }

/* v0.7 \u2014 reusable UI kit glue: semantic variants layered on the v0.6 primitives. */
.cs-shell .cs-iconButton--danger:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-error) 22%, transparent); background: color-mix(in srgb, var(--cs-error) 8%, transparent); color: var(--cs-error); }
.cs-shell .cs-attachmentRemove { border: 0; }
.cs-shell .cs-quietBtn { font-weight: 500; letter-spacing: 0; }

@media (max-width: 1120px) {
  .cs-shell .cs-skillLayout { grid-template-columns: 232px minmax(0, 1fr); gap: 16px; }
}
@media (max-width: 860px) {
  .cs-shell { flex-direction: column; height: auto; min-height: 100%; overflow: visible; }
  .cs-shell .cs-sidebar { flex: none; flex-direction: row; align-items: center; width: 100%; height: auto; padding: 11px 16px; gap: 10px; overflow-x: auto; border-right: 0; border-bottom: 1px solid rgba(236, 236, 226, .1); background: #1a1f1a; }
  .cs-shell .cs-brand { flex: 0 0 auto; padding: 0; }
  .cs-shell .cs-brandText { display: none; }
  .cs-shell .cs-nav { flex: 1 1 auto; flex-direction: row; min-width: 0; margin-top: 0; gap: 2px; overflow-x: auto; }
  .cs-shell .cs-navItem { flex: 0 0 auto; min-height: 36px; padding: 8px 10px; }
  .cs-shell .cs-navBadge { display: none; }
  .cs-shell .cs-main { height: auto; min-height: 0; }
  .cs-shell .cs-topbar { min-height: 40px; padding: 10px 17px 0; }
  .cs-shell .cs-scroll { overflow: visible; padding: 0 17px 44px; }
  .cs-shell .cs-viewHead { align-items: flex-start; flex-direction: column; gap: 14px; margin-bottom: 22px; }
  .cs-shell .cs-viewTitle { font-size: 32px; }
  .cs-shell .cs-roleGrid { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .cs-shell .cs-channelGrid { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .cs-shell .cs-skillLayout { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .cs-shell .cs-skillList { flex-direction: row; max-height: none; padding: 6px; overflow-x: auto; }
  .cs-shell .cs-skillItem { flex: 0 0 auto; max-width: 220px; }
  .cs-shell .cs-skillFolder { grid-template-columns: minmax(0, 1fr); }
  .cs-shell .cs-skillTree { min-height: 0; }
  .cs-shell .cs-skillFolder .cs-skillReadonly { min-height: 280px; max-height: 420px; }
  .cs-shell .cs-composer { padding: 18px 16px; }
  .cs-shell .cs-composerBar { align-items: stretch; gap: 14px; }
  .cs-shell .cs-composerControls { flex: 1 1 100%; gap: 10px 14px; }
  .cs-shell .cs-composerActions { justify-content: flex-end; width: 100%; }
  .cs-shell .cs-composerBar .cs-composerField { flex: 1 1 200px; }
  .cs-shell .cs-composerSelect { width: 100%; max-width: none; min-width: 0; }
  .cs-shell .cs-channelPicker { width: 100%; }
  .cs-shell .cs-briefReview { padding: 20px 18px 18px; }
  .cs-shell .cs-briefFoot { align-items: stretch; flex-direction: column; }
  .cs-shell .cs-briefActions { width: 100%; }
  .cs-shell .cs-briefActions .cs-btn { flex: 1 1 auto; justify-content: center; }
  .cs-shell .cs-sessionRow { align-items: flex-start; flex-direction: column; }
  .cs-shell .cs-sessionActions { justify-content: flex-start; width: 100%; max-width: none; }
  .cs-shell .cs-modal--wide { width: 100%; }
  .cs-shell .cs-skillPicker { grid-template-columns: minmax(0, 1fr); }
  .cs-shell .cs-uploadChoices { grid-template-columns: minmax(0, 1fr); }
  .cs-shell .cs-formGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-shell .cs-compareGrid, .cs-shell .cs-judgeReasons { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 620px) {
  .cs-shell .cs-composerActions { width: 100%; }
  .cs-shell .cs-draftSave { flex: 0 0 auto; }
  .cs-shell .cs-composerActions .cs-composerSend { flex: 1 1 auto; justify-content: center; }
  .cs-shell .cs-recordHead { align-items: flex-start; flex-direction: column; }
  .cs-shell .cs-briefReview { padding: 18px 15px; }
  .cs-shell .cs-modalBackdrop { padding: 12px; }
  .cs-shell .cs-modal { max-height: 92vh; border-radius: 14px; }
  .cs-shell .cs-modalHead { padding: 20px 18px 0; }
  .cs-shell .cs-modalBody { padding: 16px 18px 6px; }
  .cs-shell .cs-modalFoot { padding: 14px 18px 16px; }
  .cs-shell .cs-editorActions { justify-content: flex-start; max-width: none; }
  .cs-shell .cs-briefTab { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cs-shell .cs-sessionMeta > span + span::before { display: none; }
  .cs-shell .cs-engineRow { align-items: flex-start; flex-wrap: wrap; padding: 18px; }
  .cs-shell .cs-engineRow > .cs-btn { flex: 1 1 100%; }
}
/* v0.9 \u2014 per-Bot model and reasoning summary */
.cs-shell .cs-roleModel { margin-top: 4px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  .cs-shell *, .cs-shell *::before, .cs-shell *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
`;

  // src/client/factory.tsx
  var import_jsx_runtime5 = __toESM(require_jsx_runtime(), 1);
  var NAV_ITEMS = [
    { key: "main", label: "\u4E3B Bot", icon: "home" },
    { key: "create", label: "\u521B\u4F5C", icon: "sparkle" },
    { key: "roles", label: "Bot", icon: "role" },
    { key: "skills", label: "Skill", icon: "skill" },
    { key: "platforms", label: "\u5E73\u53F0", icon: "platform" }
  ];
  async function waitForNativeSession(sessions, sessionId, options = {}) {
    const attempts = options.attempts ?? 30;
    const intervalMs = options.intervalMs ?? 100;
    const has = () => Boolean(sessions?.list?.getSnapshot?.()?.byId?.[sessionId]);
    if (has()) return true;
    const pull = async () => {
      try {
        if (typeof sessions?.refresh === "function") await sessions.refresh();
      } catch {
      }
    };
    await pull();
    if (has()) return true;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
      if (has()) return true;
      if (attempt % 5 === 4) await pull();
    }
    return has();
  }
  function createClientPlugin(React) {
    const { useState, useEffect, useRef } = React;
    const core = createCore(React);
    const create = createCreatePages(React, core);
    const studio = createStudioPages(React, core);
    const main = createMainPages(React, core);
    const { Icon, Button, Spinner } = core;
    let openSessionImpl = null;
    function StudioIcon({ size = 20 }) {
      return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { style: { display: "grid", placeItems: "center", width: size, height: size, color: "inherit" }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "sparkle", size: Math.max(15, Number(size) - 3) }) });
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
      const [view, setView] = useState(props.__view || "main");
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
      }, [view]);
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
      async function openSession(sessionId) {
        const opener = props.__openSession || openSessionImpl;
        if (!opener) {
          notify("\u5F53\u524D\u73AF\u5883\u65E0\u6CD5\u6253\u5F00 DSH \u4F1A\u8BDD\uFF0C\u8BF7\u7A0D\u540E\u4ECE\u300C\u521B\u4F5C\u8BB0\u5F55\u300D\u91CD\u8BD5\u3002", "error");
          return false;
        }
        try {
          await opener(sessionId);
          return true;
        } catch (error) {
          notify(error instanceof Error ? error.message : "\u6253\u5F00 DSH \u4F1A\u8BDD\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", "error");
          return false;
        }
      }
      function navigate(next) {
        setView(next);
      }
      const pendingBriefs = snapshot ? snapshot.creations.filter((item) => Boolean(item.brief) && !item.executionSessionId).length : 0;
      const pendingSkills = snapshot ? snapshot.skills.filter(isSkillDraftChanged).length : 0;
      const navBadges = {
        main: { count: snapshot ? (snapshot.approvals ?? []).filter((approval) => approval.status === "pending").length : 0, unit: "\u5F85\u786E\u8BA4" },
        create: { count: pendingBriefs, unit: "\u5F85\u786E\u8BA4" },
        skills: { count: pendingSkills, unit: "\u5F85\u53D1\u5E03" }
      };
      let page = null;
      if (snapshot) {
        if (view === "create") {
          page = /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            create.CreatePage,
            {
              snapshot,
              runAction,
              onOpenSession: openSession
            }
          );
        } else if (view === "main") {
          page = /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(main.MainPage, { snapshot, runAction, onOpenSession: openSession });
        } else if (view === "roles") {
          page = /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(studio.RolesPage, { snapshot, runAction });
        } else if (view === "skills") {
          page = /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            studio.SkillsPage,
            {
              snapshot,
              runAction,
              onOpenSession: openSession
            }
          );
        } else if (view === "platforms") {
          page = /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(studio.PlatformsPage, { snapshot, runAction });
        }
      }
      const toastIcon = toast?.kind === "error" ? "alert" : toast?.kind === "success" ? "check" : "info";
      return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "cs-shell", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("style", { children: STUDIO_CSS }),
        snapshot ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("aside", { className: "cs-sidebar", "aria-label": `${PRODUCT_NAME} \u5BFC\u822A`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", className: "cs-brand", onClick: () => navigate("main"), "aria-label": "\u8FD4\u56DE\u4E3B Bot \u5165\u53E3", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cs-brandMark", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "sparkle", size: 20 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cs-brandText", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cs-brandTitle", children: PRODUCT_NAME }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("nav", { className: "cs-nav", "aria-label": "\u5DE5\u4F5C\u533A", children: NAV_ITEMS.map((item) => {
              const active = view === item.key;
              const badge = navBadges[item.key];
              const badgeCount = badge?.count ?? 0;
              return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                "button",
                {
                  type: "button",
                  className: `cs-navItem${active ? " cs-navItem--active" : ""}`,
                  onClick: () => navigate(item.key),
                  "aria-current": active ? "page" : void 0,
                  "aria-label": badge && badgeCount ? `${item.label} ${badgeCount}` : void 0,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cs-navIcon", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: item.icon, size: 18 }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cs-navLabel", children: item.label }),
                    badge && badgeCount ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cs-navBadge", title: `${badgeCount} \u9879${badge.unit}`, children: badgeCount }) : null
                  ]
                },
                item.key
              );
            }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "cs-main", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("header", { className: "cs-topbar", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "cs-topMeta", children: [
              busy ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cs-metaText", children: "\u5904\u7406\u4E2D\u2026" }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "cs-refreshBtn", onClick: refresh, "aria-label": "\u5237\u65B0\u5DE5\u4F5C\u533A", title: "\u5237\u65B0\u5DE5\u4F5C\u533A", disabled: busy, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "refresh", size: 16 }) })
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "cs-scroll", ref: scrollRef, children: page })
          ] })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "cs-loadingScreen", role: "status", "aria-live": "polite", children: loading ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Spinner, { size: 22 }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "cs-loadingTitle", children: "\u6B63\u5728\u6253\u5F00\u672C\u5730\u5DE5\u4F5C\u533A" })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "cs-loadError", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "cs-emptyIcon", style: { margin: "0 auto 13px" }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "alert", size: 21 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "cs-loadingTitle", children: "\u6CA1\u80FD\u6253\u5F00\u5DE5\u4F5C\u533A" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "cs-loadingText", style: { marginTop: 7 }, children: loadError || "\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "primary", icon: "refresh", iconSize: 15, style: { marginTop: 16 }, onClick: loadInitial, children: "\u91CD\u65B0\u52A0\u8F7D" })
        ] }) }),
        toast ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: `cs-toast cs-toast--${toast.kind}`, role: "status", "aria-live": "polite", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cs-toastIcon", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: toastIcon, size: 12 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: toast.message })
        ] }) : null
      ] });
    }
    function apply(ctx) {
      openSessionImpl = async (sessionId) => {
        const ready = await waitForNativeSession(ctx.sessions, sessionId);
        if (!ready) {
          throw new Error("\u4F1A\u8BDD\u5DF2\u521B\u5EFA\uFF0C\u4F46\u8FD8\u6CA1\u6709\u51FA\u73B0\u5728 DSH \u4F1A\u8BDD\u5217\u8868\u4E2D\u3002\u8BF7\u7A0D\u5019\u4ECE\u300C\u521B\u4F5C\u8BB0\u5F55\u300D\u91CD\u8BD5\u6253\u5F00\u3002");
        }
        ctx.uiWorkspace.openSession(sessionId);
      };
      ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: "creator-studio" }, App));
      ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
        name: "sidebar.panellist",
        id: "creator-studio",
        order: 12,
        label: PRODUCT_NAME
      }, StudioIcon));
    }
    return {
      inject: ["slots", "uiWorkspace", "sessions"],
      apply,
      App,
      Icon,
      __components: {
        ...create,
        ...studio,
        ...main,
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
