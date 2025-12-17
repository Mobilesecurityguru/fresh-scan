import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, Smartphone, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Download() {
  return (
    <div className="min-h-screen gradient-hero">
      <Header />
      <main className="container px-4 py-16">
        <div className="max-w-2xl mx-auto text-center">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Download FreshTrack
          </h1>
          <p className="text-lg text-muted-foreground mb-12">
            Get the FreshTrack app on your device
          </p>

          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <Card>
              <CardHeader>
                <Smartphone className="w-12 h-12 mx-auto mb-4 text-primary" />
                <CardTitle>Mobile App</CardTitle>
                <CardDescription>
                  Coming soon - iOS and Android apps
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button disabled className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Coming Soon
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Globe className="w-12 h-12 mx-auto mb-4 text-primary" />
                <CardTitle>Web App</CardTitle>
                <CardDescription>
                  Use FreshTrack in your browser
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild className="w-full" variant="default">
                  <Link to="/">
                    Open Web App
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="text-center">
            <Link to="/">
              <Button variant="ghost">
                ← Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

