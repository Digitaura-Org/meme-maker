import { useState, useEffect } from "react";
import { categoriesApi, memesApi, type Category, type Meme } from "@/lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, Database, List, Grid } from "lucide-react";

const ApiDataViewer = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [memes, setMemes] = useState<Meme[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("categories");

  const fetchData = async () => {
    setLoading(true);
    try {
      const [catsData, memesData] = await Promise.all([
        categoriesApi.getAll(),
        memesApi.getAll()
      ]);
      setCategories(catsData);
      setMemes(memesData);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <section className="container mx-auto px-4 py-8">
      <Card className="border-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                API Data Viewer
              </CardTitle>
              <CardDescription className="mt-2">
                View all categories and memes from the backend API (No authentication required)
              </CardDescription>
            </div>
            <Button onClick={fetchData} disabled={loading} variant="outline" size="sm">
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="categories">
                <List className="w-4 h-4 mr-2" />
                Categories ({categories.length})
              </TabsTrigger>
              <TabsTrigger value="memes">
                <Grid className="w-4 h-4 mr-2" />
                Memes ({memes.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="categories" className="mt-4">
              {loading ? (
                <div className="text-center py-8">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
                  <p className="text-muted-foreground">Loading categories...</p>
                </div>
              ) : categories.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No categories found</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {categories.map((category) => (
                    <Card key={category.id} className="border">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <span>{category.icon}</span>
                            <span>{category.name}</span>
                          </CardTitle>
                          <Badge variant="secondary">{category.id}</Badge>
                        </div>
                        <CardDescription>{category.nameAr}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {category.subcategories && category.subcategories.length > 0 ? (
                          <div>
                            <p className="text-sm font-medium mb-2">Subcategories:</p>
                            <div className="flex flex-wrap gap-2">
                              {category.subcategories.map((sub) => (
                                <Badge key={sub.id} variant="outline" className="text-xs">
                                  {sub.nameAr} ({sub.name})
                                </Badge>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">No subcategories</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="memes" className="mt-4">
              {loading ? (
                <div className="text-center py-8">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
                  <p className="text-muted-foreground">Loading memes...</p>
                </div>
              ) : memes.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No memes found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {memes.map((meme) => (
                      <Card key={meme.id} className="border">
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between mb-2">
                            <CardTitle className="text-base">{meme.titleAr}</CardTitle>
                            <Badge variant={meme.type === "video" ? "destructive" : meme.type === "sticker" ? "secondary" : "default"}>
                              {meme.type}
                            </Badge>
                          </div>
                          <CardDescription className="text-xs">{meme.title}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            <div className="flex items-center gap-4 text-sm">
                              <span className="text-muted-foreground">Category:</span>
                              <Badge variant="outline">{meme.category_id}</Badge>
                            </div>
                            {meme.subcategory_id && (
                              <div className="flex items-center gap-4 text-sm">
                                <span className="text-muted-foreground">Subcategory:</span>
                                <Badge variant="outline">{meme.subcategory_id}</Badge>
                              </div>
                            )}
                            <div className="flex items-center gap-4 text-sm">
                              <span className="text-muted-foreground">Likes:</span>
                              <span className="font-medium">{meme.likes}</span>
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                              <span className="text-muted-foreground">Downloads:</span>
                              <span className="font-medium">{meme.downloads}</span>
                            </div>
                            <div className="pt-2">
                              <a
                                href={meme.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-primary hover:underline break-all"
                              >
                                {meme.url}
                              </a>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </section>
  );
};

export default ApiDataViewer;


