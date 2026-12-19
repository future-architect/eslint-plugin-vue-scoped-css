import type { NestingInfo } from "../../utils/selectors.ts";
import {
  isNestingAtRule,
  findNestingSelectors,
  findNestingSelector,
} from "../../utils/selectors.ts";
import type {
  VCSSSelectorValueNode,
  VCSSStyleRule,
  VCSSAtRule,
  VCSS,
} from "../../ast.ts";
import type { ResolvedSelectors } from "./css-selector-resolver.ts";
import {
  CSSSelectorResolver,
  ResolvedSelector,
} from "./css-selector-resolver.ts";

export class SCSSSelectorResolver extends CSSSelectorResolver {
  /**
   * Resolve nesting selector
   * @param {Node[]} selectorNodes the selector
   * @param {ResolvedSelector[]} parentSelectors parent selectors
   * @param {Node} container the container node
   * @returns {ResolvedSelector[]} resolved selectors
   */
  protected resolveNestingSelectors(
    owner: ResolvedSelectors,
    selectorNodes: VCSSSelectorValueNode[],
    parentSelectors: ResolvedSelectors,
    container: VCSSAtRule | VCSSStyleRule,
  ): ResolvedSelector[] {
    if (isNestingAtRule(container)) {
      return this.resolveSelectorForNestContaining(
        owner,
        selectorNodes,
        findNestingSelector(selectorNodes),
        parentSelectors,
        container,
      );
    }
    return this.resolveSelectorForSCSSNesting(
      owner,
      selectorNodes,
      parentSelectors,
      container,
    );
  }

  /**
   * Resolve nesting selector for lang SCSS
   * @param {Node[]} selectorNodes the selector
   * @param {ResolvedSelector[]} parentSelectors parent selectors
   * @param {Node} container the container node
   * @returns {ResolvedSelector[]} resolved selectors
   */
  private resolveSelectorForSCSSNesting(
    owner: ResolvedSelectors,
    selectorNodes: VCSSSelectorValueNode[],
    parentSelectors: ResolvedSelectors,
    container: VCSSAtRule | VCSSStyleRule,
  ): ResolvedSelector[] {
    const nesting = findNestingSelector(selectorNodes);
    if (nesting != null) {
      let resolvedSelectors = this.resolveSelectorForNestContaining(
        owner,
        selectorNodes,
        nesting,
        parentSelectors,
        container,
      );

      let hasNesting = true;
      while (hasNesting) {
        hasNesting = false;
        const nextResolvedSelectors = [];
        for (const resolvedSelector of resolvedSelectors) {
          const nextNesting = findNextNestingSelector(
            resolvedSelector,
            container,
          );
          if (nextNesting) {
            hasNesting = true;
            nextResolvedSelectors.push(
              ...this.resolveSelectorForNestContaining(
                owner,
                resolvedSelector.selector,
                nextNesting,
                parentSelectors,
                container,
              ),
            );
          }
        }
        if (!hasNesting) {
          break;
        }
        resolvedSelectors = nextResolvedSelectors;
      }
      return resolvedSelectors;
    }

    // SCSS css nesting
    return this.resolveSelectorForImplicitNesting(
      owner,
      selectorNodes,
      parentSelectors,
      container,
    );
  }
}

export { ResolvedSelector };

/**
 * Find next nesting selector
 */
export function findNextNestingSelector(
  resolved: ResolvedSelector,
  container: VCSSAtRule | VCSSStyleRule,
): NestingInfo | null {
  for (const nest of findNestingSelectors(resolved.selector)) {
    let parent: VCSS = nest.node.parent;
    while (
      parent &&
      parent.type !== "VCSSAtRule" &&
      parent.type !== "VCSSStyleRule"
    ) {
      parent = parent.parent;
    }
    if (parent === container) {
      return nest;
    }
  }
  return null;
}
