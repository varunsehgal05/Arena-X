'use client';
export const dynamic = "force-dynamic";

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Dropdown, DropdownContent, DropdownItem, DropdownSeparator, DropdownTrigger } from '@/components/ui/dropdown';
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalFooter } from '@/components/ui/modal';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Progress, ProgressIndicator, ProgressLabel, ProgressValue } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useState } from 'react';

export default function UIPlayground() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-8 p-8">
      <h1 className="text-3xl font-bold text-center text-white">Arena-X UI Component Playground</h1>
      <p className="text-center text-muted-foreground max-w-2xl mx-auto">
        Interactive showcase of all Arena-X UI components following the design system
      </p>

      {/* Buttons Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Buttons</h2>
        <div className="flex flex-wrap gap-4">
          <Button variant="default">Default Button</Button>
          <Button variant="outline">Outline Button</Button>
          <Button variant="secondary">Secondary Button</Button>
          <Button variant="ghost">Ghost Button</Button>
          <Button variant="destructive">Destructive Button</Button>
          <Button variant="link">Link Button</Button>
        </div>
      </section>

      {/* Input Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Input</h2>
        <div className="space-y-4">
          <Input placeholder="Enter text..." className="w-full max-w-xs" />
          <Input placeholder="With error" className="w-full max-w-xs" aria-invalid="true" />
        </div>
      </section>

      {/* Badge Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Badges</h2>
        <div className="flex flex-wrap gap-2">
          <Badge variant="default">Default</Badge>
          <Badge variant="live">Live</Badge>
          <Badge variant="pro">Pro</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="destructive">Destructive</Badge>
        </div>
      </section>

      {/* Avatar Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Avatars</h2>
        <div className="flex flex-wrap gap-4">
          <Avatar>
            <AvatarImage src="https://api.dicebear.com/7.x/initials/svg?seed=John&background=bc13fe&color=fff" />
          </Avatar>
          <Avatar>
            <AvatarFallback>JD</AvatarFallback>
          </Avatar>
          <Avatar size="lg">
            <AvatarImage src="https://api.dicebear.com/7.x/initials/svg?seed=Jane&background=bc13fe&color=fff" />
          </Avatar>
          <Avatar size="sm">
            <AvatarFallback>AB</AvatarFallback>
          </Avatar>
        </div>
      </section>

      {/* Dropdown Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Dropdown</h2>
        <Dropdown>
          <DropdownTrigger className="w-[200px]">
            <Button variant="outline">Select Option</Button>
          </DropdownTrigger>
          <DropdownContent className="w-[200px]">
            <DropdownItem>Option 1</DropdownItem>
            <DropdownItem>Option 2</DropdownItem>
            <DropdownSeparator />
            <DropdownItem variant="destructive">Delete Item</DropdownItem>
          </DropdownContent>
        </Dropdown>
      </section>

      {/* Modal Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Modal</h2>
        <Button variant="default" onClick={() => setModalOpen(true)}>
          Open Modal
        </Button>
        <Modal open={modalOpen} onOpenChange={setModalOpen}>
          <ModalContent className="max-w-xl">
            <ModalHeader>
              <ModalTitle>Modal Title</ModalTitle>
              <ModalDescription>This is a modal description demonstrating the Modal component.</ModalDescription>
            </ModalHeader>
            <ModalFooter>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="default" onClick={() => setModalOpen(false)}>
                Confirm
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </section>

      {/* Tooltip Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Tooltip</h2>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline">Hover me</Button>
          </TooltipTrigger>
          <TooltipContent>
            This is a tooltip with helpful information.
          </TooltipContent>
        </Tooltip>
      </section>

      {/* Skeleton Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Skeleton Loaders</h2>
        <div className="space-y-4">
          <Skeleton className="h-4 w-64" />
          <Skeleton.text className="h-4 w-48" />
          <Skeleton.circle className="h-8 w-8" />
          <Skeleton.square className="h-8 w-8" />
        </div>
      </section>

      {/* Table Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Table</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>John Doe</TableCell>
              <TableCell>Developer</TableCell>
              <TableCell>
                <Badge variant="success">Active</Badge>
              </TableCell>
              <TableCell>
                <Button variant="outline" size="xs">Edit</Button>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Jane Smith</TableCell>
              <TableCell>Designer</TableCell>
              <TableCell>
                <Badge variant="live">Streaming</Badge>
              </TableCell>
              <TableCell>
                <Button variant="outline" size="xs">Edit</Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </section>

      {/* Card Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Card</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Card Title</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                This is a card component demonstrating the Arena-X design system.
              </p>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader>
              <CardTitle>Another Card</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Badge variant="pro">Pro User</Badge>
                <Badge variant="live">Online</Badge>
                <Button variant="outline" className="w-full">View Profile</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Separator Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Separators</h2>
        <div className="flex items-center gap-4">
          <span>Section Title</span>
          <Separator className="h-px w-24 bg-muted" />
          <span>Section Title</span>
        </div>
        <Separator className="my-6" />
        <div className="flex flex-col items-center gap-2">
          <span>Vertical Section</span>
          <Separator orientation="vertical" className="w-px h-12 bg-muted" />
          <span>Vertical Section</span>
        </div>
      </section>

      {/* Progress Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Progress Bar</h2>
        <div className="space-y-4">
          <Progress className="w-full max-w-xs">
            <ProgressLabel>Upload Progress</ProgressLabel>
            <ProgressValue>65%</ProgressValue>
            <ProgressIndicator className="w-[65%]" />
          </Progress>

          <Progress className="w-full max-w-xs">
            <ProgressLabel>Processing</ProgressLabel>
            <ProgressValue>Completed</ProgressValue>
            <ProgressIndicator className="w-full" />
          </Progress>
        </div>
      </section>

      {/* Tabs Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4 text-white">Tabs</h2>
        <Tabs defaultValue="tab1" className="w-full max-w-xl">
          <TabsList>
            <TabsTrigger value="tab1">Overview</TabsTrigger>
            <TabsTrigger value="tab2">Stats</TabsTrigger>
            <TabsTrigger value="tab3">Settings</TabsTrigger>
          </TabsList>
          <TabsContent value="tab1">
            <p className="text-muted-foreground">
              Overview content goes here. This demonstrates the Tabs component
              with clean, accessible styling.
            </p>
          </TabsContent>
          <TabsContent value="tab2">
            <p className="text-muted-foreground">
              Stats content with data visualization would go here.
            </p>
          </TabsContent>
          <TabsContent value="tab3">
            <p className="text-muted-foreground">
              Settings and configuration options would appear here.
            </p>
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}