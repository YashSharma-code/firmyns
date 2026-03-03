import { useState, lazy, Suspense } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TabSkeleton } from "@/components/shared/PageSkeleton";

const UploadCenter = lazy(() => import("./UploadCenter"));
const Documents = lazy(() => import("./Documents"));
const FounderDataRoom = lazy(() => import("./FounderDataRoom"));

export default function DocumentsHub() {
  const [tab, setTab] = useState("upload");

  return (
    <div className="animate-fade-in">
      <PageHeader title="Documents" />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="upload">Upload</TabsTrigger>
          <TabsTrigger value="vault">Document Vault</TabsTrigger>
          <TabsTrigger value="data-room">Data Room</TabsTrigger>
        </TabsList>

        <Suspense fallback={<TabSkeleton />}>
          <TabsContent value="upload"><UploadCenter /></TabsContent>
          <TabsContent value="vault"><Documents /></TabsContent>
          <TabsContent value="data-room"><FounderDataRoom /></TabsContent>
        </Suspense>
      </Tabs>
    </div>
  );
}
