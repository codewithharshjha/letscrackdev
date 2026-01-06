import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { categories } from '@/modules/categories/data/categories'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { createResource, updateResource, getResourceById } from '@/lib/api/resources.api'
import { useErrorHandler } from '@/contexts/ErrorContext'
import { useToast } from '@/contexts/ToastContext'

export default function AdminEditResource() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  // Check if this is a new resource: either no id param (route /admin/resources/new) or id is 'new'
  const isNew = !id || id === 'new' || location.pathname === '/admin/resources/new'
  const { handleError } = useErrorHandler()
  const { showSuccess } = useToast()

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    url: '',
    categorySlug: '',
    tags: '',
    difficulty: 'beginner' as 'beginner' | 'intermediate' | 'advanced',
  })

  const [isLoading, setIsLoading] = useState(false)
  const [isFetching, setIsFetching] = useState(false)

  // Fetch existing resource for editing
  useEffect(() => {
    const fetchResource = async () => {
      if (!isNew && id) {
        try {
          setIsFetching(true)
          const response = await getResourceById(id)
          if (response.success && response.data.resource) {
            const resource = response.data.resource
            // Find category by matching the category name
            const category = categories.find(cat => 
              cat.name.toLowerCase() === resource.category.toLowerCase()
            )
            
            setFormData({
              title: resource.title,
              description: resource.description,
              url: resource.link,
              categorySlug: category?.slug || '',
              tags: resource.tags.join(', '),
              difficulty: resource.difficulty || 'beginner',
            })
          }
        } catch (error) {
          handleError(error, {
            showToast: true,
            logError: true,
            context: { component: 'EditResource', action: 'fetchResource' },
          })
        } finally {
          setIsFetching(false)
        }
      }
    }

    fetchResource()
  }, [id, isNew, handleError])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log('[EditResource] Form submitted', { isNew, formData })
    setIsLoading(true)

    try {
      // Validate required fields
      if (!formData.title.trim()) {
        throw new Error('Title is required')
      }
      if (!formData.description.trim()) {
        throw new Error('Description is required')
      }
      if (!formData.url.trim()) {
        throw new Error('URL is required')
      }
      if (!formData.categorySlug) {
        throw new Error('Please select a category')
      }

      // Find category name from slug
      const selectedCategory = categories.find(cat => cat.slug === formData.categorySlug)
      if (!selectedCategory) {
        throw new Error('Please select a valid category')
      }

      // Convert tags from comma-separated string to array
      const tagsArray = formData.tags
        ? formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
        : []

      // Prepare data for API
      const resourceData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        link: formData.url.trim(),
        category: selectedCategory.name, // Use category name, not slug
        tags: tagsArray,
        difficulty: formData.difficulty,
      }

      console.log('[EditResource] Prepared resource data:', resourceData)
      console.log('[EditResource] Checking conditions - isNew:', isNew, 'id:', id, 'id type:', typeof id)

      // Determine if this is a create or update operation
      const isCreateOperation = isNew || !id || id === 'new'
      
      if (isCreateOperation) {
        // Create new resource
        console.log('[EditResource] Creating new resource...')
        console.log('[EditResource] API endpoint will be: POST /v1/resources')
        console.log('[EditResource] Request payload:', JSON.stringify(resourceData, null, 2))
        
        try {
          console.log('[EditResource] About to call createResource API...')
          const response = await createResource(resourceData)
          console.log('[EditResource] Create response received:', response)
          console.log('[EditResource] Response success:', response?.success)
          console.log('[EditResource] Response data:', response?.data)
          
          if (response && response.success) {
            console.log('[EditResource] Resource created successfully!')
            showSuccess('Resource created successfully!')
            // Navigate immediately - the resources page will refresh
            navigate('/admin/resources')
          } else {
            const errorMsg = response?.message || 'Failed to create resource'
            console.error('[EditResource] Create failed:', errorMsg)
            throw new Error(errorMsg)
          }
        } catch (apiError) {
          console.error('[EditResource] API call failed:', apiError)
          throw apiError
        }
      } else {
        // Update existing resource - only if we have a valid ID and it's not 'new'
        if (!id || id === 'new') {
          console.error('[EditResource] Invalid ID for update - id:', id)
          throw new Error('Resource ID is required for update')
        }
        
        console.log('[EditResource] Updating resource with id:', id)
        console.log('[EditResource] API endpoint will be: PATCH /v1/resources/' + id)
        console.log('[EditResource] Request payload:', JSON.stringify(resourceData, null, 2))
        
        try {
          console.log('[EditResource] About to call updateResource API with id:', id)
          console.log('[EditResource] updateResource function:', typeof updateResource)
          console.log('[EditResource] Calling updateResource now...')
          
          // Direct API call test
          const responsePromise = updateResource(id, resourceData)
          console.log('[EditResource] API call promise created:', responsePromise)
          
          const response = await responsePromise
          console.log('[EditResource] Update response received:', response)
          console.log('[EditResource] Response success:', response?.success)
          console.log('[EditResource] Response data:', response?.data)
          
          if (response && response.success) {
            console.log('[EditResource] Resource updated successfully!')
            showSuccess('Resource updated successfully!')
            // Small delay before navigation to ensure success message is shown
            setTimeout(() => {
              navigate('/admin/resources')
            }, 500)
          } else {
            const errorMsg = response?.message || 'Failed to update resource'
            console.error('[EditResource] Update failed:', errorMsg)
            throw new Error(errorMsg)
          }
        } catch (apiError) {
          console.error('[EditResource] API call failed:', apiError)
          console.error('[EditResource] Error details:', {
            message: apiError instanceof Error ? apiError.message : String(apiError),
            stack: apiError instanceof Error ? apiError.stack : undefined,
            error: apiError
          })
          throw apiError
        }
      }
    } catch (error) {
      console.error('[EditResource] Error in handleSubmit:', error)
      handleError(error, {
        showToast: true,
        logError: true,
        context: { component: 'EditResource', action: 'handleSubmit' },
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white/40 dark:bg-gray-800/40 backdrop-blur-sm border-b border-gray-200/50 dark:border-gray-700/50">
        <div className="max-w-6xl mx-auto px-4 pt-20 pb-12">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-black dark:text-white mb-2">
                {isNew ? 'Add New Resource' : 'Edit Resource'}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {isNew ? 'Create a new resource for the platform' : 'Update resource details'}
              </p>
            </div>
            <Button variant="ghost" onClick={() => navigate('/admin')} size="sm">
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <Card className="p-8">
            {isFetching ? (
              <div className="text-center py-8">
                <p className="text-gray-600 dark:text-gray-400">Loading resource...</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Title *
                </label>
                <Input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  placeholder="Enter resource title"
                  rounded="default"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-transparent resize-y"
                  placeholder="Enter resource description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  URL *
                </label>
                <Input
                  type="url"
                  name="url"
                  value={formData.url}
                  onChange={handleChange}
                  required
                  placeholder="https://example.com"
                  rounded="default"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category *
                </label>
                <select
                  name="categorySlug"
                  value={formData.categorySlug}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-transparent"
                >
                  <option value="">Select a category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tags
                </label>
                <Input
                  type="text"
                  name="tags"
                  value={formData.tags}
                  onChange={handleChange}
                  placeholder="React, Free, Beginner (comma-separated)"
                  rounded="default"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Separate tags with commas
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Difficulty *
                </label>
                <select
                  name="difficulty"
                  value={formData.difficulty}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-transparent"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div className="flex items-center gap-4 pt-4">
                <Button 
                  type="submit" 
                  disabled={isLoading || isFetching} 
                  variant="primary" 
                  size="lg"
                  onClick={() => {
                    // Let the form handle submission
                  }}
                >
                  {isLoading ? 'Saving...' : isNew ? 'Create Resource' : 'Save Changes'}
                </Button>
                <Button
                  type="button"
                  onClick={() => navigate('/admin/resources')}
                  variant="outline"
                  size="lg"
                  disabled={isLoading}
                >
                  Cancel
                </Button>
              </div>
            </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
