import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Users, Receipt, MessageSquare, Shield, Star } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Building2 className="text-primary text-2xl mr-2" />
              <h1 className="text-xl font-medium text-gray-900">Aski Apt Mngr</h1>
            </div>
            <Button 
              onClick={() => window.location.href = '/api/login'}
              className="bg-primary hover:bg-primary/90"
              data-testid="login-button"
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl md:text-6xl">
            Apartment Management
            <span className="text-primary block">Made Simple</span>
          </h1>
          <p className="mt-3 max-w-md mx-auto text-base text-gray-500 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
            Streamline your apartment association management with our comprehensive platform for expenses, communications, and member management.
          </p>
          <div className="mt-5 max-w-md mx-auto sm:flex sm:justify-center md:mt-8">
            <Button 
              size="lg"
              onClick={() => window.location.href = '/api/login'}
              className="bg-primary hover:bg-primary/90"
              data-testid="hero-login-button"
            >
              Get Started Today
            </Button>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900">
              Everything you need to manage your apartment association
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Powerful features designed for apartment associations, admins, and members
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="text-center">
              <CardHeader>
                <div className="mx-auto h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Member Management</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Easy enrollment, role management, and member directory with apartment-specific access control.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="mx-auto h-12 w-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <Receipt className="h-6 w-6 text-secondary" />
                </div>
                <CardTitle>Expense Tracking</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Track maintenance expenses, upload receipts, and manage event-specific budgets with approval workflows.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="mx-auto h-12 w-12 bg-accent/10 rounded-lg flex items-center justify-center">
                  <MessageSquare className="h-6 w-6 text-accent" />
                </div>
                <CardTitle>Communication Hub</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Send announcements, manage events, and maintain secure communication between admins and members.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="mx-auto h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Association Registration</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Simple registration process with admin approval workflow and automatic admin assignment.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="mx-auto h-12 w-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <Shield className="h-6 w-6 text-secondary" />
                </div>
                <CardTitle>Secure Banking</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Connect bank accounts, initiate UPI transfers, and maintain financial transparency.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="mx-auto h-12 w-12 bg-accent/10 rounded-lg flex items-center justify-center">
                  <Star className="h-6 w-6 text-accent" />
                </div>
                <CardTitle>Annual Renewals</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Automated renewal tracking with configurable periods and admin reassignment capabilities.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-primary">
        <div className="max-w-7xl mx-auto py-16 px-4 sm:py-20 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-white">
              Ready to simplify your apartment management?
            </h2>
            <p className="mt-4 text-lg text-blue-100">
              Join apartment associations already using Aski Apt Mngr to streamline their operations.
            </p>
            <Button 
              size="lg"
              variant="secondary"
              className="mt-8"
              onClick={() => window.location.href = '/api/login'}
              data-testid="cta-login-button"
            >
              Start Managing Today
            </Button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-50">
        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <Building2 className="text-primary text-xl mr-2" />
              <span className="text-lg font-medium text-gray-900">Aski Apt Mngr</span>
            </div>
            <p className="text-gray-600">
              Comprehensive apartment association management platform
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
