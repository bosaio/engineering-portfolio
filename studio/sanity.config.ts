
import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { schemaTypes } from './schemaTypes'

export default defineConfig({
  name: 'portfolio',
  title: 'Engineering Portfolio',

  projectId: process.env.SANITY_STUDIO_PROJECT_ID!,
  dataset: process.env.SANITY_STUDIO_DATASET || 'production',

  plugins: [
    structureTool({
      structure: S =>
        S.list()
          .title('Content')
          .items([
            S.listItem()
              .title('Site settings')
              .child(
                S.document()
                  .schemaType('siteSettings')
                  .documentId('siteSettings')
              ),

            S.listItem()
              .title('Homepage')
              .child(
                S.document()
                  .schemaType('homePage')
                  .documentId('homePage')
              ),

            S.documentTypeListItem('caseStudy'),

            S.documentTypeListItem('article'),

            S.listItem()
              .title('Professional profile')
              .child(
                S.document()
                  .schemaType('profile')
                  .documentId('profile')
              )
          ])
    }),

    visionTool()
  ],

  schema: {
    types: schemaTypes
  },

  document: {
    newDocumentOptions: items =>
      items.filter(
        i => ![
          'homePage',
          'profile',
          'siteSettings'
        ].includes(i.templateId)
      )
  }
})
