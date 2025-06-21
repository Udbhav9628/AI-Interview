import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";

const codeStyle = {
    background: "#23272f",
    borderRadius: "0.5rem",
    padding: "1rem",
    fontSize: "1rem",
    color: "#e0e6ed",
    margin: "0.5rem 0",
    overflowX: "auto",
};

const headingStyle = [
    "text-gray-100",
    "font-bold",
    "mt-4",
    "mb-2"
].join(" ");

const blockquoteStyle = {
    background: "#23272f",
    borderLeft: "4px solid #7c3aed",
    color: "#b3b8c5",
    padding: "0.75em 1em",
    margin: "1em 0",
    borderRadius: "0.5em",
    fontStyle: "italic",
};

const ulStyle = {
    marginLeft: "1.5em",
    marginBottom: "1em",
    color: "#e0e6ed",
};

const olStyle = {
    marginLeft: "1.5em",
    marginBottom: "1em",
    color: "#e0e6ed",
};

const liStyle = {
    marginBottom: "0.25em",
};

interface MarkdownComponentProps {
    blockMatch: string;
}

const MarkdownComponent = ({ blockMatch }: MarkdownComponentProps) => {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
                h1: ({ children }) => <h1 className={`${headingStyle} text-3xl`}>{children}</h1>,
                h2: ({ children }) => <h2 className={`${headingStyle} text-2xl`}>{children}</h2>,
                h3: ({ children }) => <h3 className={`${headingStyle} text-xl`}>{children}</h3>,
                h4: ({ children }) => <h4 className={`${headingStyle} text-lg`}>{children}</h4>,
                h5: ({ children }) => <h5 className={`${headingStyle} text-base`}>{children}</h5>,
                h6: ({ children }) => <h6 className={`${headingStyle} text-sm`}>{children}</h6>,
                blockquote: ({ children }) => (
                    <blockquote style={blockquoteStyle}>{children}</blockquote>
                ),
                ul: ({ children }) => <ul style={ulStyle}>{children}</ul>,
                ol: ({ children }) => <ol style={olStyle}>{children}</ol>,
                li: ({ children }) => <li style={liStyle}>{children}</li>,
                code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || "");
                    return !inline && match ? (
                        <SyntaxHighlighter
                            style={vscDarkPlus}
                            language={match[1]}
                            PreTag="div"
                            customStyle={codeStyle}
                            {...props}
                        >
                            {String(children).replace(/\n$/, "")}
                        </SyntaxHighlighter>
                    ) : (
                        <code
                            className={className}
                            style={{
                                background: "#23272f",
                                borderRadius: "0.25rem",
                                padding: "0.2em 0.4em",
                                color: "#e0e6ed",
                            }}
                            {...props}
                        >
                            {children}
                        </code>
                    );
                },
            }}
        >
            {blockMatch}
        </ReactMarkdown>
    );
};

export default MarkdownComponent;