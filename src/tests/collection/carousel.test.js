/*
 * Carousel test cases
 *
 * Responsive layout
 * - On mobile, show one full card and a preview of the next card.
 * - On tablets, show two full cards while keeping horizontal navigation.
 * - On desktop, wrap the cards into a three-column grid and hide the pager.
 * - When all cards fit, hide the pager and keep the cards at their starting position.
 * - On resize, update the pager and keep the current position if it is still reachable;
 *   otherwise, move to the last reachable position.
 *
 * Pagination
 * - Render one dot per reachable position, not one per card when multiple cards fit.
 * - Clicking a dot moves to its position and updates the active indicator.
 * - Adjacent dots advance the carousel by one card, even when multiple cards fit.
 * - At the last position, fully reveal the last card without leaving trailing space.
 *
 * Dragging and swiping
 * - Horizontal mouse drags and touch swipes move the cards with the pointer.
 * - Vertical touch gestures scroll the page without moving the carousel.
 * - A short drag returns to the current position; a long enough drag snaps in its direction.
 * - Dragging past either end meets resistance and snaps back to the boundary on release.
 * - Releasing outside the carousel still settles the position and ends the drag.
 * - Cancelling a gesture ends the drag and leaves the carousel at a valid position.
 * - Dragging one carousel does not move or change the active dot of another.
 *
 * Interactive content and accessibility
 * - Card links and form controls work on click or tap without starting carousel navigation.
 * - Dragging from interactive content does not accidentally activate that content.
 * - Changing carousel position does not change which card's form control is selected.
 * - Pager dots have accessible names, expose the current position, and work by keyboard.
 * - Keyboard focus on card controls remains visible, including when tabbing to a card
 *   that was outside the viewport.
 */