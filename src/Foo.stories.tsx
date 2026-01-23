import type { Meta, StoryObj } from "@storybook/react-vite";

import { Foo } from "./Foo";
import { allModes } from "../.storybook/modes";

// More on how to set up stories at: https://storybook.js.org/docs/writing-stories#default-export
const meta = {
  component: Foo,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    chromatic: {
      modes: {
        light: allModes["light"],
        dark: allModes["dark"],
      },
    },
  },
  // args: {},
  // argTypes: {},
} satisfies Meta<typeof Foo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const St1: Story = {
  name: "Default",
  args: {},
  render: (args) => (
    <>
      <style>{`
        .story-toc-wrapper {
          --menuWidth: 14em;
          --menuPaddingLeft: 3em;
        }
        .story-toc-wrapper .toc {
          position: fixed;
          left: var(--menuPaddingLeft);
          top: 5em;
          padding: 1em;
          width: var(--menuWidth);
          line-height: 2;
        }
        .story-contents {
          padding: 2em 2em 2em calc(var(--menuWidth) + var(--menuPaddingLeft) + 2em);
          font-size: 16px;
          line-height: 1.6;
          max-width: 1200px;
        }
        .story-contents article {
          padding: 1em;
          max-width: 800px;
          font-size: 1.2em;
        }
        .story-contents h2,
        .story-contents h3 {
          padding-top: 1em;
        }
        .story-contents img {
          max-width: 100%;
        }
        @media screen and (max-width: 1200px) {
          .story-contents {
            font-size: 14px;
          }
        }
      `}</style>
      <div className="story-toc-wrapper">
        <Foo {...args} />
        <div className="story-contents">
          <article>
            <section id="intro">
              <h2>Progress Nav</h2>
              <p>
                This page demonstrates an idea for how progress can be
                visualized inside of a standard page nav. Scroll the page and
                note how the marker animates to highlight all of the sections
                that are currently on screen.
              </p>
              <p>
                The rest of the content below is taken from
                slides.com/developers. Take a look at that to see how the
                progress nav looks on a real page.
              </p>
              <p>
                Created by Hakim El Hattab |{" "}
                <a href="http://hakim.se">hakim.se</a> |{" "}
                <a href="https://twitter.com/hakimel">@hakimel</a>
              </p>
              <h2>Slides for Developers</h2>
              <p>
                We strive to make Slides a great and flexible tool for
                developers. Presentations created on Slides are HTML documents
                under the hood, so generally anything that HTML can do, Slides
                can do. We make it easy to access and edit the underlying HTML
                and CSS through the Developer Mode.
              </p>
              <p>
                There's also an API for creating new presentations with preset
                content and we're aiming to add additional APIs in the future.
              </p>
            </section>

            <section>
              <div id="dev">
                <h2>Developer Mode</h2>
                <p>
                  The Slides editor has a developer mode which is useful if you
                  know a bit of HTML and CSS. With this mode active you will be
                  able to modify the underlying HTML of your deck, allowing you
                  to make adjustments that the Slides editor does not provide
                  interface options for.
                </p>
                <p>
                  To enable the developer mode open the editor settings in the
                  bottom left corner.
                </p>
              </div>

              <div id="dev-edit-html">
                <h3>Editing HTML</h3>
                <p>
                  The per-slide HTML editor can be accessed from the slide
                  options area. It gives you raw access to the current slide's
                  HTML, allowing you to change anything you like. Note that some
                  elements, such as &lt;script&gt; and &lt;link&gt;, are not
                  allowed for security reasons.
                </p>
              </div>

              <div id="dev-element-classes">
                <h3>Element Classes</h3>
                <p>
                  As a paying Slides customer you have access to the CSS editor
                  which allows you to add custom styles to your deck. By turning
                  on the developer mode a new "class name" field will appear for
                  any block that you focus. This allows you to easily target a
                  specific element with your CSS.
                </p>
                <p>
                  Here's an example that defines an "upside-down" class using
                  custom CSS and applies it to a text block.
                </p>
              </div>

              <div id="dev-slide-classes">
                <h3>Slide Classes</h3>
                <p>
                  Just like you can add custom classes to individual elements
                  it's also possible to add custom classes at the slide level.
                  This can be used to apply broader changes to the whole slide
                  like inverting text and icon colors or changing the slide
                  transition.
                </p>
                <p>
                  Under the hood the slide background element is separate from
                  the slide itself.
                </p>
              </div>

              <div id="dev-export-html">
                <h3>Export HTML</h3>
                <p>
                  You can access the complete HTML for all slides in your deck
                  inside of the export panel, under "Export to reveal.js". This
                  provides a way of exporting your deck markup and the core
                  Slides styles to reveal.js. There are a few limitations with
                  exporting this way but it should provide a good starting
                  point.
                </p>
              </div>
            </section>

            <section>
              <div id="css">
                <h2>CSS Editor</h2>
                <p>
                  The CSS editor lets you author custom styles for your
                  presentation with a real-time preview of the result. It's
                  available as an option inside of the Style panel of the
                  presentation editor.
                </p>
                <p>
                  The editor preprocesses styles using LESS, though you're free
                  to write plain CSS as well. We apply the styles in real-time
                  as you type so there's no need to leave the editor or even
                  press a refresh button to see what you're getting.
                </p>
              </div>
              <div id="css-fonts">
                <h3>Custom Fonts</h3>
                <p>
                  You can load custom fonts from Typekit and Google fonts and
                  apply them using custom CSS.
                </p>
              </div>
              <div id="css-developer-mode">
                <h3>Developer Mode</h3>
                <p>
                  If you turn on the developer mode you can also add custom
                  classes to any focused element. This is a convenient way to
                  easily apply your CSS to specific elements.
                </p>
              </div>

              <div id="css-examples">
                <h3>Examples</h3>
                <p>
                  Here are some examples of what you can do with custom CSS in
                  your presentations.
                </p>
              </div>
            </section>
          </article>
        </div>
      </div>
    </>
  ),
};
