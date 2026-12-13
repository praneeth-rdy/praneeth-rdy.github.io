import React from "react"
import { graphql, type HeadFC, type PageProps } from "gatsby"
import Layout from "../components/Layout"
import Seo from "../components/Seo"
import { SeoType } from "../types/ui"

// The page is created per existing post (gatsby-node), so markdownRemark and
// its frontmatter/html are always present.
const BlogPostTemplate = ({
  data,
  location,
}: PageProps<Queries.BlogPostBySlugQuery>) => {
  const post = data.markdownRemark!

  return (
    <Layout location={location}>
      <article className={`post-content no-image`}>
        <header className="post-content-header">
          <h1 className="post-content-title">{post.frontmatter!.title}</h1>
        </header>

        {post.frontmatter!.subtext && (
          <p className="post-content-excerpt">{post.frontmatter!.subtext}</p>
        )}
        <div
          className="post-content-body"
          dangerouslySetInnerHTML={{ __html: post.html ?? "" }}
        />

        <footer className="post-content-footer" />
      </article>
    </Layout>
  )
}

export default BlogPostTemplate

export const Head: HeadFC<Queries.BlogPostBySlugQuery> = ({
  data,
  location,
}) => (
  <Seo
    title={data.markdownRemark!.frontmatter!.title!}
    description={
      data.markdownRemark!.frontmatter!.description ||
      data.markdownRemark!.excerpt
    }
    pathname={location.pathname}
    type={SeoType.Article}
    // The post's own 1200 x 630 card (share.png beside index.md), if it has
    // one; Seo falls back to the site-wide card otherwise.
    image={data.shareImage?.publicURL}
  >
    <meta
      property="article:published_time"
      content={data.markdownRemark!.frontmatter!.isoDate!}
    />
  </Seo>
)

export const pageQuery = graphql`
  query BlogPostBySlug($slug: String!, $directory: String!) {
    markdownRemark(fields: { slug: { eq: $slug } }) {
      id
      excerpt(pruneLength: 160)
      html
      frontmatter {
        title
        date(formatString: "MMMM DD, YYYY")
        isoDate: date
        subtext
        description
      }
    }
    shareImage: file(
      sourceInstanceName: { eq: "blogs" }
      relativeDirectory: { eq: $directory }
      name: { eq: "share" }
      extension: { eq: "png" }
    ) {
      publicURL
    }
  }
`
